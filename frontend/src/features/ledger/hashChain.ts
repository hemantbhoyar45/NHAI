import * as Crypto from 'expo-crypto';

/**
 * Calculates a cryptographic SHA-256 hash chaining the previous block 
 * with the canonical JSON representation of the current record.
 * 
 * Satisfies architecture constraint G9 for tamper-evident offline storage.
 */
export async function calculateRecordHash(prevHash: string, recordFields: any): Promise<string> {
  try {
    // 1. Create a canonical string representation of the new record
    // Ensure keys are sorted if necessary for strict determinism across devices
    const canonicalString = JSON.stringify(recordFields, Object.keys(recordFields).sort());
    
    // 2. Chain with the previous hash
    const combined = prevHash + canonicalString;
    
    // 3. Cryptographic digest
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      combined
    );
    
    return hash;
  } catch (e) {
    console.error("Failed to generate cryptographic hash chain:", e);
    throw new Error("Ledger Integrity Failure");
  }
}
