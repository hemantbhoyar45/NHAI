export const BlazeFaceService = {
  detectFace: async (frame: any) => {
    return { faceDetected: true, bounds: {}, confidence: 0.99 };
  }
};
