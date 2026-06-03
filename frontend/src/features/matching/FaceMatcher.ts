export const FaceMatcher = {
  /**
   * Computes the cosine similarity between two numeric vectors.
   * optimized for 512-d arrays (avoiding map/reduce overhead in JS).
   */
  matchEmbedding(probeEmbedding: number[], storedEmbedding: number[]): number {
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
};
