"""
backend/tests/conftest.py
Shared fixtures for NETRA AI backend unit tests.
"""
import hashlib
import pytest
from app.schemas import AttendanceRecord, GeoPoint, SyncRequest


# ── helpers ──────────────────────────────────────────────────────────────────

GENESIS_HASH = "0" * 64  # sentinel prev_hash for the first record in a chain


def _compute_hash(
    record_id: str,
    employee_id: str,
    device_id: str,
    timestamp: str,
    lat: float,
    lng: float,
    accuracy_m: float,
    trust_score: int,
    face_match_score: float,
    liveness_score: float,
    liveness_mode: str,
    prev_hash: str,
) -> str:
    """
    Deterministic SHA-256 identical to LedgerVerifier.calculate_hash().
    Uses pipe-delimited format with fixed float precision.
    """
    payload = "|".join([
        record_id,
        employee_id,
        device_id,
        timestamp,
        f"{lat:.6f}",
        f"{lng:.6f}",
        f"{accuracy_m:.2f}",
        str(trust_score),
        f"{face_match_score:.4f}",
        f"{liveness_score:.4f}",
        liveness_mode,
        prev_hash,
    ])
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def make_record(
    *,
    record_id: str,
    employee_id: str = "EMP001",
    device_id: str = "DEV-ALPHA",
    timestamp: str = "2025-06-01T09:00:00.000Z",
    lat: float = 28.613939,
    lng: float = 77.209023,
    accuracy_m: float = 10.0,
    trust_score: int = 85,
    face_match_score: float = 0.95,
    liveness_score: float = 0.97,
    liveness_mode: str = "passive",
    prev_hash: str = GENESIS_HASH,
    tamper_hash: bool = False,
) -> AttendanceRecord:
    """Build a fully-valid AttendanceRecord with a correct record_hash."""
    record_hash = _compute_hash(
        record_id=record_id,
        employee_id=employee_id,
        device_id=device_id,
        timestamp=timestamp,
        lat=lat,
        lng=lng,
        accuracy_m=accuracy_m,
        trust_score=trust_score,
        face_match_score=face_match_score,
        liveness_score=liveness_score,
        liveness_mode=liveness_mode,
        prev_hash=prev_hash,
    )
    if tamper_hash:
        record_hash = "deadbeef" * 8  # deliberately wrong

    return AttendanceRecord(
        record_id=record_id,
        employee_id=employee_id,
        device_id=device_id,
        timestamp=timestamp,
        geo=GeoPoint(lat=lat, lng=lng, accuracy_m=accuracy_m),
        trust_score=trust_score,
        face_match_score=face_match_score,
        liveness_score=liveness_score,
        liveness_mode=liveness_mode,
        prev_hash=prev_hash,
        record_hash=record_hash,
        sync_status="pending",
    )


def build_chain(
    n: int = 3,
    employee_id: str = "EMP001",
    id_prefix: str = "",
) -> list[AttendanceRecord]:
    """
    Build a valid linked chain of *n* AttendanceRecords.
    Each record's prev_hash points to the preceding record's record_hash.
    Pass *id_prefix* to ensure record_ids are unique across multiple chains.
    """
    records = []
    prev_hash = GENESIS_HASH
    prefix = f"{id_prefix}-" if id_prefix else ""
    for i in range(n):
        record_id = f"{prefix}REC{i:04d}"
        timestamp = f"2025-06-01T09:{i:02d}:00.000Z"
        r = make_record(
            record_id=record_id,
            employee_id=employee_id,
            timestamp=timestamp,
            prev_hash=prev_hash,
        )
        records.append(r)
        prev_hash = r.record_hash
    return records


# ── fixtures ─────────────────────────────────────────────────────────────────

@pytest.fixture
def single_valid_record() -> AttendanceRecord:
    return make_record(record_id="REC0001", prev_hash=GENESIS_HASH)


@pytest.fixture
def valid_chain_3() -> list[AttendanceRecord]:
    return build_chain(n=3)


@pytest.fixture
def valid_chain_10() -> list[AttendanceRecord]:
    return build_chain(n=10)


@pytest.fixture
def mock_sync_repo():
    """In-memory mock of SyncRepository for idempotency tests."""
    from unittest.mock import MagicMock
    repo = MagicMock()
    repo._store: dict[str, dict] = {}

    def batch_write(records: list[dict]):
        for r in records:
            repo._store[r["record_id"]] = r

    repo.batch_write.side_effect = batch_write
    return repo
