import { useState, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import { useStore, CLASS_NAMES } from '../store.js';

/**
 * Loads a TF.js GraphModel from user-uploaded files (model.json + .bin shards,
 * optional class_names.json). Exposes { loadFromFiles, status, error, progress }.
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

        const model = await tf.loadGraphModel(
          tf.io.browserFiles([modelJson, ...weightFiles])
        );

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
