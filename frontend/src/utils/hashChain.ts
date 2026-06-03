// Simple SHA256 helper wrapper simulation
export function calculateRecordHash(prevHash: string, recordFields: any): string {
  const canonicalString = JSON.stringify(recordFields);
  // Simulating SHA256 hashing for offline sandbox
  let hash = 0;
  const combined = prevHash + canonicalString;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return "hash_" + Math.abs(hash).toString(16).padStart(8, '0');
}
