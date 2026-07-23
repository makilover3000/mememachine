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
  // Bumped on every enable(). WebcamPanel uses it as the <Webcam> key so a retry
  // after a denied prompt remounts the element — otherwise `enabled` is already
  // true, nothing re-renders, and getUserMedia is never called a second time.
  const [attempt, setAttempt] = useState(0);

  const enable = useCallback(() => {
    setError(null);
    setEnabled(true);
    setAttempt((n) => n + 1);
  }, []);

  const onUserMedia = useCallback(() => {
    setError(null);
    setReady(true);
  }, []);
  const onUserMediaError = useCallback((e) => {
    setError(e?.message || e?.name || 'Camera blocked');
    setReady(false);
  }, []);

  return { enabled, ready, error, attempt, enable, onUserMedia, onUserMediaError };
}
