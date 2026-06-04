"""
backend/tests/test_ledger_verifier.py

Unit tests for LedgerVerifierService — the cryptographic hash-chain engine.

Coverage targets:
  ✓ calculate_hash   — determinism, field sensitivity, float precision
  ✓ verify_chain     — happy paths (empty, single, multi-record)
  ✓ tamper detection — bad self-hash, broken linkage, field mutation
  ✓ edge cases       — out-of-order input, boundary trust/score values
"""
import hashlib
import pytest

from app.services.ledger_verifier import LedgerVerifierService
from app.schemas import AttendanceRecord, GeoPoint
from tests.conftest import (
    GENESIS_HASH,
    build_chain,
    make_record,
    _compute_hash,
)


# ─────────────────────────────────────────────────────────────────────────────
# 1.  calculate_hash — determinism
# ─────────────────────────────────────────────────────────────────────────────

class TestCalculateHashDeterminism:
    """Same inputs must always produce the same output."""

    def test_hash_is_64_hex_chars(self, single_valid_record):
        h = LedgerVerifierService.calculate_hash(single_valid_record)
        assert len(h) == 64
        assert all(c in "0123456789abcdef" for c in h)

    def test_hash_is_stable_across_calls(self, single_valid_record):
        h1 = LedgerVerifierService.calculate_hash(single_valid_record)
        h2 = LedgerVerifierService.calculate_hash(single_valid_record)
        assert h1 == h2

    def test_hash_matches_manual_computation(self, single_valid_record):
        r = single_valid_record
        expected = _compute_hash(
            record_id=r.record_id,
            employee_id=r.employee_id,
            device_id=r.device_id,
            timestamp=r.timestamp,
            lat=r.geo.lat,
            lng=r.geo.lng,
            accuracy_m=r.geo.accuracy_m,
            trust_score=r.trust_score,
            face_match_score=r.face_match_score,
            liveness_score=r.liveness_score,
            liveness_mode=r.liveness_mode,
            prev_hash=r.prev_hash,
        )
        assert LedgerVerifierService.calculate_hash(r) == expected


# ─────────────────────────────────────────────────────────────────────────────
# 2.  calculate_hash — field sensitivity (changing any field changes the hash)
# ─────────────────────────────────────────────────────────────────────────────

class TestCalculateHashFieldSensitivity:
    """Each field must independently contribute to the digest."""

    def _mutate_and_rehash(self, base: AttendanceRecord, **overrides) -> str:
        """Return the hash of a record with some fields overridden."""
        data = base.model_dump()
        for key, val in overrides.items():
            if "." in key:
                outer, inner = key.split(".", 1)
                data[outer][inner] = val
            else:
                data[key] = val
        r = AttendanceRecord(**data)
        return LedgerVerifierService.calculate_hash(r)

    def test_record_id_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, record_id="DIFFERENT-ID")
        assert original != mutated

    def test_employee_id_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, employee_id="EMP999")
        assert original != mutated

    def test_device_id_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, device_id="DEV-BETA")
        assert original != mutated

    def test_timestamp_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, timestamp="2025-06-01T10:00:00.000Z")
        assert original != mutated

    def test_trust_score_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, trust_score=50)
        assert original != mutated

    def test_face_match_score_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, face_match_score=0.50)
        assert original != mutated

    def test_liveness_score_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, liveness_score=0.50)
        assert original != mutated

    def test_liveness_mode_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, liveness_mode="passive+active")
        assert original != mutated

    def test_prev_hash_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, prev_hash="a" * 64)
        assert original != mutated

    def test_lat_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, **{"geo.lat": 19.076090})
        assert original != mutated

    def test_lng_sensitivity(self, single_valid_record):
        original = LedgerVerifierService.calculate_hash(single_valid_record)
        mutated = self._mutate_and_rehash(single_valid_record, **{"geo.lng": 72.877426})
        assert original != mutated


# ─────────────────────────────────────────────────────────────────────────────
# 3.  calculate_hash — float precision guard
# ─────────────────────────────────────────────────────────────────────────────

class TestFloatPrecision:
    """Floats beyond the encoded precision must NOT change the hash."""

    def test_lat_precision_6dp(self):
        r1 = make_record(record_id="P001", lat=28.613939123)
        r2 = make_record(record_id="P001", lat=28.613939456)
        # Both round to 28.613939 at 6 dp — hashes must match
        assert LedgerVerifierService.calculate_hash(r1) == LedgerVerifierService.calculate_hash(r2)

    def test_face_match_precision_4dp(self):
        r1 = make_record(record_id="P002", face_match_score=0.950011)
        r2 = make_record(record_id="P002", face_match_score=0.950049)
        # Both round to 0.9500 at 4 dp — hashes must match
        assert LedgerVerifierService.calculate_hash(r1) == LedgerVerifierService.calculate_hash(r2)


# ─────────────────────────────────────────────────────────────────────────────
# 4.  verify_chain — happy paths
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyChainHappyPaths:

    def test_empty_list_is_valid(self):
        assert LedgerVerifierService.verify_chain([]) is True

    def test_single_record_is_valid(self, single_valid_record):
        assert LedgerVerifierService.verify_chain([single_valid_record]) is True

    def test_three_record_chain_is_valid(self, valid_chain_3):
        assert LedgerVerifierService.verify_chain(valid_chain_3) is True

    def test_ten_record_chain_is_valid(self, valid_chain_10):
        assert LedgerVerifierService.verify_chain(valid_chain_10) is True

    def test_chain_passes_with_shuffled_input(self, valid_chain_10):
        """verify_chain must sort by timestamp before checking linkage."""
        import random
        shuffled = valid_chain_10[:]
        random.shuffle(shuffled)
        assert LedgerVerifierService.verify_chain(shuffled) is True


# ─────────────────────────────────────────────────────────────────────────────
# 5.  verify_chain — tamper detection
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyChainTamperDetection:

    def test_bad_self_hash_on_first_record(self, valid_chain_3):
        """Forging the first record's hash is caught."""
        tampered = valid_chain_3[0].model_copy(update={"record_hash": "bad" * 21 + "x"})
        chain = [tampered] + valid_chain_3[1:]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_bad_self_hash_on_middle_record(self, valid_chain_3):
        tampered = valid_chain_3[1].model_copy(update={"record_hash": "0" * 64})
        chain = [valid_chain_3[0], tampered, valid_chain_3[2]]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_bad_self_hash_on_last_record(self, valid_chain_3):
        tampered = valid_chain_3[2].model_copy(update={"record_hash": "f" * 64})
        chain = valid_chain_3[:2] + [tampered]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_broken_prev_hash_linkage(self, valid_chain_3):
        """Breaking the chain link between record 1 and 2 is detected."""
        tampered = valid_chain_3[2].model_copy(update={"prev_hash": "a" * 64})
        # Also need to recompute record_hash for that new prev_hash to make
        # the self-hash pass — we deliberately don't, so linkage fails first
        chain = valid_chain_3[:2] + [tampered]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_tampered_geo_field_is_detected(self, valid_chain_3):
        """Changing a field post-signing invalidates the self-hash."""
        original = valid_chain_3[1]
        mutated_geo = GeoPoint(lat=0.0, lng=0.0, accuracy_m=original.geo.accuracy_m)
        tampered = original.model_copy(update={"geo": mutated_geo})
        chain = [valid_chain_3[0], tampered, valid_chain_3[2]]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_tampered_trust_score_is_detected(self, valid_chain_3):
        original = valid_chain_3[0]
        tampered = original.model_copy(update={"trust_score": 10})
        chain = [tampered] + valid_chain_3[1:]
        assert LedgerVerifierService.verify_chain(chain) is False

    def test_single_record_with_bad_hash_fails(self):
        r = make_record(record_id="BAD001", tamper_hash=True)
        assert LedgerVerifierService.verify_chain([r]) is False


# ─────────────────────────────────────────────────────────────────────────────
# 6.  verify_chain — boundary / edge cases
# ─────────────────────────────────────────────────────────────────────────────

class TestVerifyChainEdgeCases:

    def test_boundary_trust_score_zero(self):
        r = make_record(record_id="EDGE001", trust_score=0)
        assert LedgerVerifierService.verify_chain([r]) is True

    def test_boundary_trust_score_100(self):
        r = make_record(record_id="EDGE002", trust_score=100)
        assert LedgerVerifierService.verify_chain([r]) is True

    def test_boundary_face_match_score_zero(self):
        r = make_record(record_id="EDGE003", face_match_score=0.0)
        assert LedgerVerifierService.verify_chain([r]) is True

    def test_boundary_face_match_score_one(self):
        r = make_record(record_id="EDGE004", face_match_score=1.0)
        assert LedgerVerifierService.verify_chain([r]) is True

    def test_liveness_mode_passive_plus_active(self):
        r = make_record(record_id="EDGE005", liveness_mode="passive+active")
        assert LedgerVerifierService.verify_chain([r]) is True

    def test_large_chain_100_records(self):
        chain = build_chain(n=100)
        assert LedgerVerifierService.verify_chain(chain) is True

    def test_multiple_employees_separate_chains_both_valid(self):
        """Each employee device produces its own genesis. Both should pass."""
        chain_a = build_chain(n=5, employee_id="EMP_A")
        chain_b = build_chain(n=5, employee_id="EMP_B")
        assert LedgerVerifierService.verify_chain(chain_a) is True
        assert LedgerVerifierService.verify_chain(chain_b) is True
