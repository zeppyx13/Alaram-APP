import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';
import { useEffect, useState } from 'react';

// Cache across mounts so navigating away/back never reloads the model.
let cachedModel: cocoSsd.ObjectDetection | null = null;
let loadingPromise: Promise<cocoSsd.ObjectDetection> | null = null;

async function loadModel(): Promise<cocoSsd.ObjectDetection> {
  if (cachedModel) return cachedModel;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    await tf.ready();
    // lite_mobilenet_v2 keeps realtime tensor-stream detection fast on weaker Android phones.
    const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
    cachedModel = model;
    return model;
  })();

  try {
    return await loadingPromise;
  } finally {
    loadingPromise = null;
  }
}

export function useModel() {
  const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(cachedModel);
  const [loading, setLoading] = useState(!cachedModel);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // Initial state already reflects the cache; only load when it's empty.
    if (cachedModel) return;
    loadModel()
      .then((m) => {
        if (active) {
          setModel(m);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Failed to load COCO-SSD model', err);
        if (active) {
          setError('Model deteksi gagal dimuat.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { model, loading, error, ready: !!model };
}
