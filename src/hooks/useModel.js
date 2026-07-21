import { useState, useCallback } from 'react';
import { useStore, CLASS_NAMES } from '../store.js';
import { loadModelFromFiles, warmupModel } from '../lib/tf.js';

/**
 * Loads a TF.js model from user-uploaded files (model.json + .bin shards,
 * optional class_names.json). Auto-detects layers-model vs graph-model.
 * Exposes { loadFromFiles, status, error, reset }.
 */
export function useModel() {
  const setModel = useStore((s) => s.setModel);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState(null);

  const loadFromFiles = useCallback(
    async (files) => {
      setStatus('loading');
      setError(null);
      try {
        const list = Array.from(files);
        // model.json exactly, else the first .json that isn't class_names.json
        const modelJson =
          list.find((f) => f.name === 'model.json') ||
          list.find((f) => f.name.endsWith('.json') && f.name !== 'class_names.json');
        const weightFiles = list.filter((f) => f.name.endsWith('.bin'));

        if (!modelJson || weightFiles.length === 0) {
          throw new Error('Missing model.json or weight (.bin) files');
        }

        // Optional class names
        let classNames = CLASS_NAMES;
        const classNamesFile = list.find((f) => f.name === 'class_names.json');
        if (classNamesFile) {
          try {
            const text = await classNamesFile.text();
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed) && parsed.length) classNames = parsed;
          } catch {
            /* keep default */
          }
        }

        const model = await loadModelFromFiles(modelJson, weightFiles);

        // Compile the WebGL shaders now — the Churner's progress crawl hides it,
        // so the first real webcam frame isn't a several-hundred-ms stall.
        await warmupModel(model);

        setModel(model, classNames);
        setStatus('ready');
        return { ok: true };
      } catch (e) {
        console.error('Model load failed:', e);
        setError(e?.message || 'Model failed to load');
        setStatus('error');
        return { ok: false, error: e };
      }
    },
    [setModel]
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);

  return { loadFromFiles, status, error, reset };
}
