/**
 * EchoMind-AI Client-Side Computer Vision Pipeline
 * - Face Detection & 128D Descriptors via @vladmandic/face-api (weights in /public/models)
 * - Personal Object & Heirloom Feature Embeddings via MobileNet V2 (TensorFlow.js)
 */

type FaceApiModule = typeof import("@vladmandic/face-api");
type MobileNetModel = Awaited<ReturnType<typeof import("@tensorflow-models/mobilenet")["load"]>>;

let faceApiInstance: FaceApiModule | null = null;
let faceModelsPromise: Promise<FaceApiModule> | null = null;
let mobileNetPromise: Promise<MobileNetModel> | null = null;

export interface ExtractedVisionFeature {
  descriptor: number[];
  confidence: number;
  box?: { x: number; y: number; width: number; height: number };
  mode: "face_128d" | "object_mobilenet_128d";
}

/**
 * Loads @vladmandic/face-api and its neural weights from /models once.
 */
export async function loadFaceVisionModels(): Promise<FaceApiModule> {
  if (typeof window === "undefined") {
    throw new Error("Vision models can only run in the browser.");
  }

  if (faceModelsPromise) return faceModelsPromise;

  faceModelsPromise = (async () => {
    const faceapi = await import("@vladmandic/face-api");
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri("/models"),
      faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
      faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
      faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
    ]);
    faceApiInstance = faceapi;
    return faceapi;
  })();

  return faceModelsPromise;
}

/**
 * Loads MobileNet V2 for heirloom & personal object feature extraction (FR-FRM-03).
 */
export async function loadObjectVisionModel(): Promise<MobileNetModel> {
  if (typeof window === "undefined") {
    throw new Error("Object vision model can only run in the browser.");
  }

  if (mobileNetPromise) return mobileNetPromise;

  mobileNetPromise = (async () => {
    const tfCore = await import("@tensorflow/tfjs-core");
    // Reuse @vladmandic/face-api's WebGL backend if/when registering so kernels are never registered twice
    if (!tfCore.findBackend("webgl")) {
      await import("@vladmandic/face-api");
    }
    const mobilenet = await import("@tensorflow-models/mobilenet");
    return mobilenet.load({ version: 2, alpha: 0.5 });
  })();

  return mobileNetPromise;
}

/**
 * Extracts a 128-dimensional facial embedding from an image, video frame, or canvas.
 */
export async function extractFaceDescriptor(
  input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<ExtractedVisionFeature | null> {
  const faceapi = faceApiInstance || (await loadFaceVisionModels());

  let detection = await faceapi
    .detectSingleFace(input, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.55 }))
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    detection = await faceapi
      .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }))
      .withFaceLandmarks()
      .withFaceDescriptor();
  }

  if (!detection) return null;

  const box = detection.detection.box;
  const width = "videoWidth" in input ? input.videoWidth || input.width : input.width;
  const height = "videoHeight" in input ? input.videoHeight || input.height : input.height;

  return {
    descriptor: Array.from(detection.descriptor).map((v) => Number(v.toFixed(6))),
    confidence: Number(detection.detection.score.toFixed(3)),
    box: {
      x: width ? Number((box.x / width).toFixed(4)) : 0,
      y: height ? Number((box.y / height).toFixed(4)) : 0,
      width: width ? Number((box.width / width).toFixed(4)) : 1,
      height: height ? Number((box.height / height).toFixed(4)) : 1,
    },
    mode: "face_128d",
  };
}

/**
 * Extracts a normalized 128D feature embedding for personal objects & heirloom photographs (FR-FRM-03).
 */
export async function extractObjectEmbedding(
  input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<ExtractedVisionFeature> {
  const model = await loadObjectVisionModel();
  const activation = model.infer(input, true);
  const rawData = await activation.data();
  activation.dispose();

  // Pool MobileNet feature vector down to 128 dimensions and L2-normalize
  const targetDim = 128;
  const bucketSize = Math.max(1, Math.floor(rawData.length / targetDim));
  const pooled: number[] = [];

  for (let i = 0; i < targetDim; i++) {
    let sum = 0;
    const start = i * bucketSize;
    const end = Math.min(rawData.length, start + bucketSize);
    for (let j = start; j < end; j++) {
      sum += rawData[j];
    }
    pooled.push(sum / Math.max(1, end - start));
  }

  let norm = 0;
  for (const v of pooled) norm += v * v;
  norm = Math.sqrt(norm) || 1;

  return {
    descriptor: pooled.map((v) => Number((v / norm).toFixed(6))),
    confidence: 0.92,
    mode: "object_mobilenet_128d",
  };
}

/**
 * Averages multiple 128D vectors (e.g., 1-3 enrollment photos) into a single robust centroid vector.
 */
export function averageDescriptors(descriptors: number[][]): number[] {
  if (descriptors.length === 0) return [];
  const dims = descriptors[0].length;
  const centroid = new Array<number>(dims).fill(0);

  for (const desc of descriptors) {
    for (let i = 0; i < dims; i++) {
      centroid[i] += desc[i] || 0;
    }
  }

  for (let i = 0; i < dims; i++) {
    centroid[i] = Number((centroid[i] / descriptors.length).toFixed(6));
  }

  return centroid;
}

/**
 * Helper to load an external image URL into an HTMLImageElement with CORS enabled for embedding extraction.
 */
export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

