import { SmartSpectraSDK } from '@smartspectra/node-sdk/renderer';import { breathingMetrics } from '@smartspectra/node-sdk/renderer';
import { decodeMetrics } from '@smartspectra/node-sdk/messages';

const $ = id => document.getElementById(id);
const preview = $('preview');
const orb = $('orb');
const status = $('status');
const statusDot = $('status-dot');
const validation = $('validation');
const breathingValue = $('breathing-value');
const signalValue = $('signal-value');
const signalTime = $('signal-time');
const startButton = $('start');
const stopButton = $('stop');
const keyInput = $('api-key');
let sdk = null;
let samples = [];

function setStatus(label, live = false) {
  status.textContent = label;
  statusDot.classList.toggle('live', live);
  statusDot.classList.toggle('idle', !live);
}
function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function findMetric(value, patterns, depth = 0) {
  if (!value || depth > 5) return null;
  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (patterns.some(pattern => pattern.test(key))) {
        const direct = finite(child);
        if (direct !== null) return direct;
      }
    }
    for (const child of Object.values(value)) {
      const nested = findMetric(child, patterns, depth + 1);
      if (nested !== null) return nested;
    }
  }
  return null;
}
function normalizeMetrics(buffer) {
  try {
    const decoded = decodeMetrics(buffer);
    return decoded && typeof decoded.toObject === 'function' ? decoded.toObject() : decoded;
  } catch (error) {
    return { decodeError: error.message };
  }
}
function paint(breathing) {
  const rate = breathing || 12;
  const amplitude = Math.max(0.78, Math.min(1.36, 0.78 + rate / 45));
  orb.style.setProperty('--orb-scale', amplitude.toFixed(3));
  orb.style.setProperty('--orb-hue', String(Math.max(150, Math.min(205, 210 - rate * 2))));
}
function attachSdk() {
  const apiKey = keyInput.value.trim();
  if (!apiKey) throw new Error('Enter your Presage API key. It stays in this session and is never written to disk.');
  sdk = new SmartSpectraSDK({ apiKey, requestedMetrics: [...breathingMetrics] });
  sdk.on('streamAvailable', stream => { preview.srcObject = stream; });
  sdk.on('processingStatus', next => { validation.textContent = String(next); });
  sdk.on('validationStatus', (code, timestamp, hint) => {
    validation.textContent = hint ? String(hint) : String(code);
    signalTime.textContent = timestamp ? new Date().toLocaleTimeString() : 'waiting';
  });
  sdk.on('metrics', (buffer, timestamp) => {
    const data = normalizeMetrics(buffer);
    const breathing = findMetric(data, [/breath/i, /respir/i, /respiration/i]);
    const signal = breathing ?? findMetric(data, [/pulse/i, /heart/i, /rate/i]);
    if (breathing !== null) breathingValue.textContent = breathing.toFixed(1);
    if (signal !== null) signalValue.textContent = signal.toFixed(1);
    samples.push({ timestamp, breathing, signal });
    if (samples.length > 80) samples.shift();
    paint(breathing);
    setStatus('Live Presage signal', true);
  });
  sdk.on('error', (code, message, retryable) => {
    validation.textContent = message || String(code);
    setStatus(retryable ? 'Retryable SDK error' : 'SDK error', false);
  });
}
startButton.addEventListener('click', async () => {
  startButton.disabled = true;
  stopButton.disabled = false;
  try {
    attachSdk();
    setStatus('Starting camera');
    await sdk.start();
    validation.textContent = 'Camera is running. Hold still and breathe naturally.';
  } catch (error) {
    validation.textContent = error.message;
    setStatus('Ready to retry', false);
    startButton.disabled = false;
    stopButton.disabled = true;
    if (sdk) { sdk.destroy(); sdk = null; }
  }
});
stopButton.addEventListener('click', async () => {
  stopButton.disabled = true;
  try { if (sdk) await sdk.stop(); } finally {
    if (sdk) sdk.destroy();
    sdk = null;
    setStatus('Paused', false);
    validation.textContent = 'Camera released. No frames are stored by this app.';
    startButton.disabled = false;
  }
});
window.addEventListener('beforeunload', () => { if (sdk) sdk.destroy(); });
