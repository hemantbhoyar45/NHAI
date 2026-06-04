/**
 * Computes the cosine similarity between two numeric vectors.
 * Optimized for 512-d arrays (avoiding map/reduce overhead in JS).
 *
 * Declared as a worklet so it can be called from the VisionCamera frame
 * processor (which runs on a separate worklet runtime).
 */
export function matchEmbedding(probeEmbedding: number[], storedEmbedding: number[]): number {
  'worklet';
  if (probeEmbedding.length !== storedEmbedding.length) {
    throw new Error("Embedding dimension mismatch");
  }

  let dotProduct = 0.0;
  let normA = 0.0;
  let normB = 0.0;

  for (let i = 0; i < probeEmbedding.length; i++) {
    const a = probeEmbedding[i];
    const b = storedEmbedding[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
