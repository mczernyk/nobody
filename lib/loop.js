const LOOP_SRC = '/sounds/loop.mp3';
const LOOP_VOLUME = 0.2;
const STORAGE_KEY = 'nobody-loop-enabled';
const TOUCH_DEVICE_QUERY = '(hover: none) and (pointer: coarse)';
// Gapless loop start from loop.mp3 iTunSMPB metadata (44.1 kHz). End trim is not applied
// on decoded Web Audio buffers — it made desktop Chrome wrap ~1/10s too early.
const MP3_SAMPLE_RATE = 44100;
const LOOP_ENCODER_DELAY_SAMPLES = 528;

function shouldApplyGaplessTrim() {
  if (typeof window === 'undefined') return true;
  return !window.matchMedia(TOUCH_DEVICE_QUERY).matches;
}

function getGaplessLoopPoints(audioBuffer) {
  const { duration } = audioBuffer;

  if (!shouldApplyGaplessTrim()) {
    return { loopStart: 0, loopEnd: duration };
  }

  const loopStart = LOOP_ENCODER_DELAY_SAMPLES / MP3_SAMPLE_RATE;
  return { loopStart, loopEnd: duration };
}

function getAudioContextClass() {
  return window.AudioContext || window.webkitAudioContext;
}

const listeners = new Set();

let initialized = false;
let loopEnabled = false;
let playing = false;
let audioContext = null;
let gainNode = null;
let sourceNode = null;
let buffer = null;
let pendingArrayBuffer = null;
let fetchPromise = null;
let contextKeepAliveWired = false;
let engagementKeepAliveWired = false;
let intentionallyStopped = false;
let startGeneration = 0;

function notify() {
  listeners.forEach((listener) => listener());
}

function markMediaSessionPlaying() {
  if (typeof navigator === 'undefined') return;

  try {
    if (navigator.audioSession) {
      navigator.audioSession.type = 'playback';
    }
  } catch (_) {
    // older Safari
  }

  if (!navigator.mediaSession) return;

  try {
    navigator.mediaSession.playbackState = 'playing';
    if (!navigator.mediaSession.metadata) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'nobody',
        artist: 'Background loop',
      });
    }
  } catch (_) {
    // Media Session unsupported or restricted
  }
}

function markMediaSessionPaused() {
  if (typeof navigator === 'undefined' || !navigator.mediaSession) return;
  try {
    navigator.mediaSession.playbackState = 'paused';
  } catch (_) {
    // ignore
  }
}

function resumeContextIfNeeded() {
  if (!loopEnabled || intentionallyStopped || !audioContext) return;

  if (audioContext.state === 'suspended') {
    audioContext.resume()
      .then(() => {
        if (loopEnabled && !intentionallyStopped && !sourceNode) {
          startLoop().then(() => notify()).catch(() => {});
        }
      })
      .catch(() => {});
    return;
  }

  if (!sourceNode && loopEnabled && !intentionallyStopped) {
    startLoop().then(() => notify()).catch(() => {});
  }
}

function wireEngagementKeepAlive() {
  if (engagementKeepAliveWired || typeof window === 'undefined') return;
  engagementKeepAliveWired = true;

  const onEngage = () => {
    resumeContextIfNeeded();
  };

  window.addEventListener('touchstart', onEngage, { passive: true, capture: true });
  window.addEventListener('touchmove', onEngage, { passive: true, capture: true });
  window.addEventListener('scroll', onEngage, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resumeContextIfNeeded();
  });
}

function wireContextKeepAlive(ctx) {
  if (contextKeepAliveWired) return;
  contextKeepAliveWired = true;

  ctx.addEventListener('statechange', () => {
    if (loopEnabled && !intentionallyStopped && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && loopEnabled && !intentionallyStopped && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  });

  wireEngagementKeepAlive();
}

// Must run synchronously inside a user gesture on Safari/iOS.
function unlockContextFromGesture() {
  const AudioCtx = getAudioContextClass();
  if (!AudioCtx) return null;

  if (!audioContext) {
    audioContext = new AudioCtx();
    wireContextKeepAlive(audioContext);
  }

  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }

  markMediaSessionPlaying();
  return audioContext;
}

async function ensureContext() {
  const ctx = unlockContextFromGesture() || audioContext;
  if (!ctx) {
    throw new Error('Web Audio API unavailable');
  }
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
}

function fetchLoopData() {
  if (buffer || pendingArrayBuffer) return Promise.resolve(pendingArrayBuffer);
  if (fetchPromise) return fetchPromise;

  fetchPromise = fetch(LOOP_SRC)
    .then((response) => response.arrayBuffer())
    .then((arrayBuffer) => {
      pendingArrayBuffer = arrayBuffer;
      return pendingArrayBuffer;
    })
    .catch((error) => {
      fetchPromise = null;
      throw error;
    });

  return fetchPromise;
}

async function loadBuffer() {
  if (buffer) return buffer;

  const ctx = await ensureContext();
  const arrayBuffer = pendingArrayBuffer || await fetchLoopData();
  const copy = arrayBuffer.slice(0);
  buffer = await ctx.decodeAudioData(copy);
  pendingArrayBuffer = null;
  return buffer;
}

export function initLoop() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  loopEnabled = localStorage.getItem(STORAGE_KEY) === 'true';
}

export function preloadLoop() {
  if (typeof window === 'undefined') return;
  // Fetch only — do not create AudioContext outside a user gesture (Safari/iOS).
  fetchLoopData().catch(() => {});
}

let autoStartArmed = false;
let autoStartListener = null;

function removeAutoStartListener() {
  if (!autoStartListener || typeof window === 'undefined') return;
  window.removeEventListener('click', autoStartListener, true);
  window.removeEventListener('touchend', autoStartListener, true);
  autoStartListener = null;
}

export function armLoopAutoStart() {
  if (autoStartArmed || typeof window === 'undefined') return;
  autoStartArmed = true;
  initLoop();

  autoStartListener = (event) => {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    if (target?.closest?.('.loop-toggle')) return;
    if (loopEnabled && playing) {
      removeAutoStartListener();
      return;
    }

    unlockContextFromGesture();
    removeAutoStartListener();
    setLoopEnabled(true);
  };

  window.addEventListener('click', autoStartListener, true);
  window.addEventListener('touchend', autoStartListener, { capture: true, passive: true });
}

export function getLoopEnabled() {
  return loopEnabled;
}

export function isLoopPlaying() {
  return playing;
}

export function subscribeLoop(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function stopSourceNode() {
  if (!sourceNode) return;
  try {
    sourceNode.onended = null;
    sourceNode.stop();
  } catch (_) {
    // already stopped
  }
  sourceNode.disconnect();
  sourceNode = null;
}

function stopLoop() {
  intentionallyStopped = true;
  startGeneration += 1;
  stopSourceNode();
  playing = false;
  markMediaSessionPaused();
}

async function startLoop() {
  const generation = ++startGeneration;
  intentionallyStopped = false;

  const ctx = await ensureContext();
  const audioBuffer = await loadBuffer();

  if (generation !== startGeneration || !loopEnabled || intentionallyStopped) {
    return;
  }

  stopSourceNode();

  const { loopStart, loopEnd } = getGaplessLoopPoints(audioBuffer);

  sourceNode = ctx.createBufferSource();
  sourceNode.buffer = audioBuffer;
  sourceNode.loop = true;
  sourceNode.loopStart = loopStart;
  sourceNode.loopEnd = loopEnd;

  if (!gainNode) {
    gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);
  }
  gainNode.gain.value = LOOP_VOLUME;

  sourceNode.connect(gainNode);
  sourceNode.start(0, loopStart);
  playing = true;
  markMediaSessionPlaying();
}

export function setLoopEnabled(enabled) {
  if (typeof window === 'undefined') return;
  initLoop();
  loopEnabled = enabled;
  localStorage.setItem(STORAGE_KEY, String(enabled));
  notify();

  if (enabled) {
    unlockContextFromGesture();
    startLoop()
      .then(() => notify())
      .catch(() => {
        playing = false;
        notify();
      });
    return;
  }

  stopLoop();
  notify();
}

export function toggleLoop() {
  setLoopEnabled(!getLoopEnabled());
}
