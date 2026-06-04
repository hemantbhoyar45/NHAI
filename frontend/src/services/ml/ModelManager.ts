import { loadTensorflowModel } from 'react-native-fast-tflite';

class ModelManager {
  private static instance: ModelManager;
  
  private blazeFaceModel: any = null;
  private edgeFaceModel: any = null;
  private silentFaceModel: any = null;
  
  private isLoaded = false;
  private initializationPromise: Promise<void> | null = null;

  private constructor() {}

  public static getInstance(): ModelManager {
    if (!ModelManager.instance) {
      ModelManager.instance = new ModelManager();
    }
    return ModelManager.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isLoaded) return;
    if (this.initializationPromise) return this.initializationPromise;

    this.initializationPromise = (async () => {
      try {
        console.log("[ModelManager] Loading TFLite models...");
        
        // Ensure models are bundled in assets and loaded correctly via require or asset ID
        // In real app, you would require the .tflite files
        this.blazeFaceModel = await loadTensorflowModel(require('../../../assets/models/blazeface.tflite'));
        this.edgeFaceModel = await loadTensorflowModel(require('../../../assets/models/edgeface_xs.tflite'));
        this.silentFaceModel = await loadTensorflowModel(require('../../../assets/models/silent_face_pad.tflite'));
        
        this.isLoaded = true;
        console.log("[ModelManager] All models loaded successfully.");

        // TEMP: dump real tensor specs so we can write correct output parsing.
        const dump = (name: string, m: any) => {
          try {
            console.log(`[ModelSpec] ${name} INPUTS:`, JSON.stringify(m.inputs));
            console.log(`[ModelSpec] ${name} OUTPUTS:`, JSON.stringify(m.outputs));
          } catch (e) {
            console.log(`[ModelSpec] ${name} introspection failed:`, String(e));
          }
        };
        dump('blazeFace', this.blazeFaceModel);
        dump('edgeFace', this.edgeFaceModel);
        dump('silentFace', this.silentFaceModel);
      } catch (error) {
        console.error("[ModelManager] Error loading models:", error);
        throw new Error("Failed to initialize ML models");
      }
    })();

    return this.initializationPromise;
  }

  public getBlazeFace() {
    if (!this.blazeFaceModel) throw new Error("BlazeFace not initialized");
    return this.blazeFaceModel;
  }

  public getEdgeFace() {
    if (!this.edgeFaceModel) throw new Error("EdgeFace not initialized");
    return this.edgeFaceModel;
  }

  public getSilentFace() {
    if (!this.silentFaceModel) throw new Error("SilentFace not initialized");
    return this.silentFaceModel;
  }
}

export const modelManager = ModelManager.getInstance();
