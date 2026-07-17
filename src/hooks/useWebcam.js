import { useState, useCallback } from 'react';

/**
 * Small helper around webcam enable state. The actual <Webcam> element is
 * rendered by react-webcam inside WebcamPanel; this just tracks whether the
 * user has opted in and whether the stream errored.
 */
export function useWebcam() {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);

  const enable = useCallback(() => {
    setError(null);
    setEnabled(true);
  }, []);

  const onUserMedia = useCallback(() => setReady(true), []);
  const onUserMediaError = useCallback((e) => {
    setError(e?.message || 'Camera blocked');
    setReady(false);
  }, []);

  return { enabled, ready, error, enable, onUserMedia, onUserMediaError };
}
