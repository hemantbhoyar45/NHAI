import { useFrameProcessor } from 'react-native-vision-camera';
import { useSharedValue } from 'react-native-reanimated';
import { runOnJS } from 'react-native-worklets-core';
import { resize } from 'vision-camera-resize-plugin';
import { AuthState } from '../../types/auth-pipeline';
import { useAuthPipelineStore } from '../../store/authPipelineStore';
import { modelManager } from '../../services/ml/ModelManager';
import { FaceAlignment } from '../ml/FaceAlignment';
import { FaceMatcher } from '../matching/FaceMatcher';
import { calculateTrust } from './TrustScoreEngine';

export function useFacePipeline() {
  const faceBox = useSharedValue({ x: 0, y: 0, width: 0, height: 0 });
  const isAligned = useSharedValue(false);
  const spoofProbability = useSharedValue(0);

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';

    try {
      // 1. Get Pre-loaded Models
      const blazeFace = modelManager.getBlazeFace();
      const edgeFace = modelManager.getEdgeFace();
      const silentFace = modelManager.getSilentFace();

      if (!blazeFace || !edgeFace || !silentFace) return;

      // 2. Native C++ Resize for BlazeFace (128x128 RGB)
      // This prevents the JS thread from crashing on high-res camera buffers
      const resizedForDetection = resize(frame, {
        scale: { width: 128, height: 128 },
        pixelFormat: 'rgb',
        dataType: 'uint8',
      });

      // 3. TFLite Execution: Detection
      const detectionResult = blazeFace.runSync([resizedForDetection]);
      
      // Parse output (Mocked parsing logic for architecture showcase)
      const detectedFace = detectionResult && detectionResult[0] && (detectionResult[0] as any)[0] > 0.5;

      if (detectedFace) {
        // Map tensor coordinates to screen coordinates
        const scaleX = frame.width / 128;
        const scaleY = frame.height / 128;
        
        faceBox.value = {
          x: 40 * scaleX, y: 40 * scaleY, // Mock bounding box points
          width: 60 * scaleX, height: 60 * scaleY,
        };

        // 4. Alignment Check
        const dummyLandmarks = { 
          leftEye: {x:0, y:0}, rightEye: {x:0,y:0}, noseBase: {x:0,y:0},
          mouthCenter: {x:0,y:0}, leftEar: {x:0,y:0}, rightEar: {x:0,y:0} 
        };
        const alignment = FaceAlignment.checkAlignment(dummyLandmarks, faceBox.value, frame.width, frame.height);
        isAligned.value = alignment.isAligned;

        if (alignment.isAligned) {
          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.PROCESSING_LIVENESS);

          // 5. TFLite Execution: Liveness (256x256 Crop)
          const livenessCrop = resize(frame, {
            crop: { x: faceBox.value.x, y: faceBox.value.y, width: faceBox.value.width, height: faceBox.value.height },
            scale: { width: 256, height: 256 },
            pixelFormat: 'rgb',
            dataType: 'uint8',
          });
          
          const livenessResult = silentFace.runSync([livenessCrop]);
          const spoofProb = livenessResult[0] ? Number((livenessResult[0] as any)[0]) : 0.05; // Mock spoof prob
          spoofProbability.value = spoofProb;

          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.EXTRACTING_FEATURES);

          // 6. TFLite Execution: EdgeFace Embedding (112x112 Crop, Normalized Float32)
          const edgeFaceCrop = resize(frame, {
            crop: { x: faceBox.value.x, y: faceBox.value.y, width: faceBox.value.width, height: faceBox.value.height },
            scale: { width: 112, height: 112 },
            pixelFormat: 'rgb',
            dataType: 'float32',
          });
          
          const embeddingResult = edgeFace.runSync([edgeFaceCrop]);
          
          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.MATCHING);

          // 7. 1:1 Cosine Similarity Match
          const storedEmbedding = new Array(512).fill(0.01); // Load from BiometricVault in reality
          const probeEmbedding = embeddingResult[0] ? Array.from(embeddingResult[0] as Float32Array) : new Array(512).fill(0.01);
          const similarity = FaceMatcher.matchEmbedding(probeEmbedding, storedEmbedding);

          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.CALCULATING_TRUST);

          // 8. Trust Score Formula (§11)
          const livenessScore = 1.0 - spoofProb; 
          const deviceTrust = 1.0; // Assume fully bound device
          const trustResult = calculateTrust(similarity, livenessScore, deviceTrust);
          
          runOnJS(useAuthPipelineStore.getState().setTrustResult)(trustResult);
          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.DECISION);
        } else {
          runOnJS(useAuthPipelineStore.getState().setState)(AuthState.ALIGNING);
        }
      } else {
        faceBox.value = { x: 0, y: 0, width: 0, height: 0 };
        isAligned.value = false;
        runOnJS(useAuthPipelineStore.getState().setState)(AuthState.DETECTING);
      }
    } catch (e) {
      runOnJS(useAuthPipelineStore.getState().setError)("ML Pipeline Execution Error");
    }
  }, []);

  return {
    frameProcessor,
    faceBox,
    isAligned,
    spoofProbability
  };
}
