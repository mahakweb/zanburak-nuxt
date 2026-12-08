export function buildCallMediaConstraints(type = 'audio', facing = 'user') {
  const constraints = {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: false,
  };
  if (type === 'video') {
    constraints.video = {
      width: { ideal: 854 },
      height: { ideal: 480 },
      frameRate: { ideal: 24, max: 30 },
      facingMode: facing || 'user',
    };
  }
  return constraints;
}

export async function requestCallMediaStream(type = 'audio', facing = 'user') {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { stream: null, videoFallback: false, error: new Error('MediaDevicesUnavailable') };
  }
  const constraints = buildCallMediaConstraints(type, facing);
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return { stream, videoFallback: false, error: null };
  } catch (err) {
    if (type === 'video') {
      const hardwareIssue = ['NotFoundError', 'OverconstrainedError', 'NotReadableError', 'AbortError'].includes(err?.name);
      // Try audio-only whether camera failed for hardware reasons OR permission was split per-device.
      if (hardwareIssue || err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: constraints.audio,
            video: false,
          });
          return { stream: audioStream, videoFallback: true, error: null };
        } catch (audioErr) {
          return { stream: null, videoFallback: false, error: audioErr };
        }
      }
    }
    return { stream: null, videoFallback: false, error: err };
  }
}

let pendingPrime = null;

export function primeCallMedia(type = 'audio', facing = 'user') {
  clearPrimedCallMedia();
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null;
  const promise = requestCallMediaStream(type, facing);
  pendingPrime = { type, promise };
  return promise;
}

export function consumePrimedCallMedia(type = 'audio') {
  if (!pendingPrime || pendingPrime.type !== type) return null;
  const p = pendingPrime.promise;
  pendingPrime = null;
  return p;
}

export function clearPrimedCallMedia() {
  if (!pendingPrime) return;
  const p = pendingPrime.promise;
  pendingPrime = null;
  Promise.resolve(p).then((res) => {
    res?.stream?.getTracks?.().forEach((t) => {
      try { t.stop(); } catch (e) { /* noop */ }
    });
  }).catch(() => {});
}

export async function queryMediaPermissionStates(isVideo = false) {
  const result = { mic: 'unknown', cam: isVideo ? 'unknown' : 'not_needed', anyDenied: false, anyPrompt: false };
  if (typeof navigator === 'undefined' || !navigator.permissions?.query) return result;
  try {
    const micStatus = await navigator.permissions.query({ name: 'microphone' });
    result.mic = micStatus?.state || 'unknown';
  } catch (e) { /* unsupported in some browsers */ }
  if (isVideo) {
    try {
      const camStatus = await navigator.permissions.query({ name: 'camera' });
      result.cam = camStatus?.state || 'unknown';
    } catch (e) { /* unsupported in some browsers */ }
  }
  result.anyDenied = result.mic === 'denied' || (isVideo && result.cam === 'denied');
  result.anyPrompt = result.mic === 'prompt' || (isVideo && result.cam === 'prompt');
  return result;
}
