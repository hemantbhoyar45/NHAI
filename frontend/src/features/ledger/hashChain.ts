import * as Crypto from 'expo-crypto';

/**
 * Calculates a cryptographic SHA-256 hash chaining the previous block 
 * with the canonical JSON representation of the current record.
 * 
 * Satisfies architecture constraint G9 for tamper-evident offline storage.
 */
export async function calculateRecordHash(prevHash: string, recordFields: any): Promise<string> {
  try {
    const payload = [
      recordFields.record_id,
      recordFields.employee_id,
      recordFields.device_id,
      recordFields.timestamp,
      recordFields.geo.lat.toFixed(6),
      recordFields.geo.lng.toFixed(6),
      recordFields.geo.accuracy_m.toFixed(2),
      recordFields.trust_score.toString(),
      recordFields.face_match_score.toFixed(4),
      recordFields.liveness_score.toFixed(4),
      recordFields.liveness_mode,
      prevHash
    ].join('|');
    
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      payload
    );
    return hash;
  } catch (e) {
    console.error("Failed to generate cryptographic hash chain:", e);
    throw new Error("Ledger Integrity Failure");
  }
}
