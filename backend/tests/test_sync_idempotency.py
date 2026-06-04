"""
backend/tests/test_sync_idempotency.py

Unit tests for SyncService.ingest_batch() — idempotency, deduplication,
and chain-rejection behaviour.

Coverage targets:
  ✓ Valid batch accepted and written to the repo exactly once
  ✓ Idempotency — re-submitting the same batch does not create duplicates
  ✓ Invalid chain causes full batch rejection (no partial writes)
  ✓ repo.batch_write is NOT called when chain is invalid
  ✓ SyncResponse fields are correct in all paths
  ✓ Mixed-validity batch (one bad record breaks the whole chain)
"""
import pytest
from unittest.mock import MagicMock, call, patch

from app.services.sync_service import SyncService
from app.schemas import SyncRequest, SyncResponse
from tests.conftest import build_chain, make_record, GENESIS_HASH


# ─────────────────────────────────────────────────────────────────────────────
# helpers
# ─────────────────────────────────────────────────────────────────────────────

def _make_sync_request(records, device_id="DEV-ALPHA") -> SyncRequest:
    return SyncRequest(
        device_id=device_id,
        batch_signature="mock-signature",
        records=records,
    )


# ─────────────────────────────────────────────────────────────────────────────
# 1.  Valid batch — happy path
# ─────────────────────────────────────────────────────────────────────────────

class TestValidBatch:

    def test_single_record_accepted(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        record = make_record(record_id="SYNC001")
        req = _make_sync_request([record])

        resp = service.ingest_batch(req)

        assert resp.chain_valid is True
        assert resp.verified_ids == ["SYNC001"]
        assert resp.rejected_ids == []
        mock_sync_repo.batch_write.assert_called_once()

    def test_three_record_chain_accepted(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=3)
        req = _make_sync_request(records)

        resp = service.ingest_batch(req)

        assert resp.chain_valid is True
        assert len(resp.verified_ids) == 3
        assert resp.rejected_ids == []

    def test_all_records_written_to_repo(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=5)
        req = _make_sync_request(records)

        service.ingest_batch(req)

        # batch_write must have been called with all 5 records
        assert mock_sync_repo.batch_write.call_count == 1
        written = mock_sync_repo.batch_write.call_args[0][0]
        assert len(written) == 5

    def test_sync_status_upgraded_to_verified(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=2)
        req = _make_sync_request(records)

        service.ingest_batch(req)

        written = mock_sync_repo.batch_write.call_args[0][0]
        for r in written:
            assert r["sync_status"] == "verified"


# ─────────────────────────────────────────────────────────────────────────────
# 2.  Invalid batch — rejection
# ─────────────────────────────────────────────────────────────────────────────

class TestInvalidBatch:

    def test_tampered_hash_rejects_whole_batch(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        good_records = build_chain(n=3)
        bad_record = good_records[1].model_copy(update={"record_hash": "bad" * 21 + "x"})
        records = [good_records[0], bad_record, good_records[2]]
        req = _make_sync_request(records)

        resp = service.ingest_batch(req)

        assert resp.chain_valid is False
        assert resp.verified_ids == []
        assert len(resp.rejected_ids) == 3

    def test_broken_linkage_rejects_whole_batch(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=4)
        # Break linkage: give record[2] a wrong prev_hash
        broken = records[2].model_copy(update={"prev_hash": "f" * 64})
        chain = records[:2] + [broken, records[3]]
        req = _make_sync_request(chain)

        resp = service.ingest_batch(req)

        assert resp.chain_valid is False
        assert resp.verified_ids == []

    def test_repo_not_called_on_invalid_chain(self, mock_sync_repo):
        """Ensure atomicity — repo must not be touched on rejection."""
        service = SyncService(repo=mock_sync_repo)
        bad = make_record(record_id="BAD001", tamper_hash=True)
        req = _make_sync_request([bad])

        service.ingest_batch(req)

        mock_sync_repo.batch_write.assert_not_called()


# ─────────────────────────────────────────────────────────────────────────────
# 3.  Idempotency
# ─────────────────────────────────────────────────────────────────────────────

class TestIdempotency:
    """
    The service delegates persistence to the repo; the service layer must NOT
    call batch_write more than once per request. Duplicate detection at the
    storage level is the repo's responsibility — we validate call counts here.
    """

    def test_submitting_same_batch_twice_calls_repo_twice(self, mock_sync_repo):
        """
        The service itself does not deduplicate at the application layer;
        two identical requests should each result in one batch_write call,
        total = 2. Dedup is handled at the DynamoDB conditional-write level.
        """
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=3)
        req = _make_sync_request(records)

        resp1 = service.ingest_batch(req)
        resp2 = service.ingest_batch(req)

        assert mock_sync_repo.batch_write.call_count == 2
        assert resp1.chain_valid is True
        assert resp2.chain_valid is True

    def test_in_memory_store_reflects_latest_write(self, mock_sync_repo):
        """
        After two writes of the same records, the in-memory store should
        contain each record exactly once (last-write-wins semantics).
        """
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=2)
        req = _make_sync_request(records)

        service.ingest_batch(req)
        service.ingest_batch(req)

        store = mock_sync_repo._store
        assert len(store) == 2
        record_ids = {r.record_id for r in records}
        assert set(store.keys()) == record_ids

    def test_second_batch_with_new_records_extends_store(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)

        # First batch: 3 records — use unique id prefix so keys don't collide
        records_a = build_chain(n=3, employee_id="EMP_A", id_prefix="A")
        service.ingest_batch(_make_sync_request(records_a, device_id="DEV-A"))

        # Second batch: 2 records — different prefix guarantees unique record_ids
        records_b = build_chain(n=2, employee_id="EMP_B", id_prefix="B")
        service.ingest_batch(_make_sync_request(records_b, device_id="DEV-B"))

        assert mock_sync_repo.batch_write.call_count == 2
        assert len(mock_sync_repo._store) == 5  # 3 + 2 distinct keys


# ─────────────────────────────────────────────────────────────────────────────
# 4.  SyncResponse shape validation
# ─────────────────────────────────────────────────────────────────────────────

class TestSyncResponseShape:

    def test_response_is_sync_response_instance(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=1)
        resp = service.ingest_batch(_make_sync_request(records))
        assert isinstance(resp, SyncResponse)

    def test_valid_response_has_no_rejected_ids(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=2)
        resp = service.ingest_batch(_make_sync_request(records))
        assert resp.rejected_ids == []

    def test_invalid_response_has_no_verified_ids(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        bad = make_record(record_id="BAD999", tamper_hash=True)
        resp = service.ingest_batch(_make_sync_request([bad]))
        assert resp.verified_ids == []
        assert resp.chain_valid is False

    def test_verified_ids_match_submitted_record_ids(self, mock_sync_repo):
        service = SyncService(repo=mock_sync_repo)
        records = build_chain(n=4)
        expected_ids = [r.record_id for r in records]
        resp = service.ingest_batch(_make_sync_request(records))
        assert sorted(resp.verified_ids) == sorted(expected_ids)
