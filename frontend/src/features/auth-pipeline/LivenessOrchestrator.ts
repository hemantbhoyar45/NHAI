export const LivenessOrchestrator = {
  evaluatePassiveLiveness: async (frame: any): Promise<number> => {
    return Math.random(); // Liveness score (0.0 to 1.0)
  }
};
