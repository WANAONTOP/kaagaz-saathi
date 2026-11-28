const modelURL = new URL('./speech/indian-english.tar.gz', import.meta.url);
let modelPromise;

function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      if (!window.Vosk) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = new URL('./speech/vosk.js', import.meta.url).href;
          script.onload = resolve;
          script.onerror = () => { script.remove(); reject(new Error('Voice engine unavailable')); };
          document.head.append(script);
        });
      }
      const model = new window.Vosk.Model(modelURL.href, -2);
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Voice pack timed out')), 85000);
          model.on('load', ({ result }) => { clearTimeout(timer); result ? resolve() : reject(new Error('Voice pack unavailable')); });
          model.on('error', () => { clearTimeout(timer); reject(new Error('Voice pack unavailable')); });
        });
      } catch (error) { model.terminate(); throw error; }
      return model;
    })().catch(error => { modelPromise = undefined; throw error; });
  }
  return modelPromise;
}

export function canListenLocally() {
  return Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.WebAssembly);
}

export function micErrorLabel(code) {
  switch (code) {
    case 'not-allowed': return 'micPermission';
    case 'audio-capture': return 'micDevice';
    case 'no-speech': return 'micSilent';
    case 'model': return 'micPack';
    case 'network':
    case 'service-not-allowed':
    case 'language-not-supported':
    case 'timeout': return 'micService';
    default: return 'micFailed';
  }
}

export class LocalEnglishRecognition {
  constructor(confirming = false) {
    this.confirming = confirming;
  }
  async start() {
    this.active = true;
    try {
      this.audio = new AudioContext();
      await this.audio.resume();
      const model = await loadModel().catch(() => { throw new Error('model'); });
      if (!this.active) return;
      await this.audio.audioWorklet.addModule(new URL('./pcm-worklet.js', import.meta.url));
      if (!this.active) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
      });
      if (!this.active) { stream.getTracks().forEach(track => track.stop()); return; }
      this.stream = stream;
      const rate = this.audio.sampleRate;
      // A short isolated “yes” is easy to lose in general dictation. Only
      // narrow the vocabulary while the app is explicitly asking yes/no.
      // Unknown speech remains a possible result and triggers a retry.
      const choices = this.confirming ? JSON.stringify(['yes', 'no', 'yes please', 'no thanks', '[unk]']) : undefined;
      this.recognizer = new model.KaldiRecognizer(rate, choices);
      this.recognizer.on('result', ({ result }) => {
        if (!this.active) return;
        if (result.text) this.onresult?.({ results: [[{ transcript: result.text }]] });
        else if (this.finishing) this.onend?.();
      });
      this.recognizer.on('partialresult', ({ result }) => {
        if (this.active && result.partial) this.onspeechstart?.();
      });
      this.recognizer.on('error', () => this.active && this.onerror?.({ error: 'recognition' }));
      this.source = this.audio.createMediaStreamSource(stream);
      this.node = new AudioWorkletNode(this.audio, 'microphone-pcm');
      this.node.port.onmessage = ({ data }) => {
        if (this.active && !this.finishing) this.recognizer.acceptWaveformFloat(data, rate);
      };
      this.source.connect(this.node);
      // The worklet writes no samples to its output. This connection keeps it scheduled.
      this.node.connect(this.audio.destination);
      this.onstart?.();
    } catch (error) {
      if (this.active) this.onerror?.({ error: error.message === 'model' ? 'model' :
        ['NotAllowedError', 'SecurityError'].includes(error.name) ? 'not-allowed' : 'audio-capture' });
    }
  }
  stop() {
    this.finishing = true;
    if (this.recognizer) this.recognizer.retrieveFinalResult();
    else this.onend?.();
  }
  abort() {
    this.active = false;
    this.node?.port.close();
    this.node?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach(track => track.stop());
    this.recognizer?.remove();
    if (this.audio && this.audio.state !== 'closed') this.audio.close().catch(() => {});
  }
}
