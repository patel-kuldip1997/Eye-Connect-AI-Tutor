import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

let currentAudioEl: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;

export function stopTtsPlayback() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (currentAudioEl) {
    currentAudioEl.pause();
    currentAudioEl = null;
  }
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
}

export function speakInstantLocal(params: {
  text: string;
  playbackRate?: number;
  onEnd?: () => void;
}) {
  stopTtsPlayback();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    params.onEnd?.();
    return;
  }
  const utter = new SpeechSynthesisUtterance(params.text);
  utter.lang = 'en-US';
  utter.rate = params.playbackRate || 1;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.startsWith('en') && /natural|google|aria|samantha/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en'));
  if (preferred) utter.voice = preferred;
  utter.onend = () => params.onEnd?.();
  utter.onerror = () => params.onEnd?.();
  window.speechSynthesis.speak(utter);
}

export async function playSpeechAudio(params: {
  text: string;
  apiKeyHeader?: string;
  voice?: string;
  style?: string;
  playbackRate?: number;
  onEnd?: () => void;
}): Promise<void> {
  stopTtsPlayback();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.apiKeyHeader) {
    headers['x-gemini-api-key'] = params.apiKeyHeader;
  }

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      text: params.text,
      voice: params.voice || 'en-IN-NeerjaExpressiveNeural',
      gujaratiVoice: 'gu-IN-DhwaniNeural',
      englishVoice:
        params.voice && params.voice !== 'gujarat-regional'
          ? params.voice
          : 'en-IN-NeerjaExpressiveNeural',
      style: params.style,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'TTS failed' }));
    throw new Error(err.error || 'Voice playback failed');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  currentObjectUrl = url;
  const audio = new Audio(url);
  audio.playbackRate = params.playbackRate || 1;
  currentAudioEl = audio;
  audio.onended = () => {
    stopTtsPlayback();
    params.onEnd?.();
  };
  await audio.play();
}

export async function acquireMicrophoneStream(): Promise<MediaStream> {
  if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
    const isSecure = typeof window !== 'undefined' ? window.isSecureContext : false;
    throw new Error(
      isSecure
        ? 'This browser does not support microphone recording.'
        : 'Microphone requires HTTPS or localhost. On another computer/phone over LAN HTTP, use HTTPS or allow this URL in Chrome flags.',
    );
  }

  const attempts: MediaStreamConstraints[] = [
    {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    },
    {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    },
    { audio: true },
  ];

  let lastErr: unknown;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      lastErr = err;
      const name = err instanceof DOMException ? err.name : '';
      // Retry looser constraints only when hardware rejects constraints
      if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError' || name === 'TypeError') {
        continue;
      }
      break;
    }
  }

  const errName = lastErr instanceof DOMException ? lastErr.name : '';
  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    throw new Error(
      'Microphone permission denied. Allow mic in browser site settings AND Windows Privacy -> Microphone.',
    );
  }
  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    throw new Error('No microphone found on this computer. Please connect or enable a mic.');
  }
  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    throw new Error(
      'Microphone is busy in another app (Zoom, Teams, WhatsApp, or another browser tab). Close it and retry.',
    );
  }
  throw new Error(
    lastErr instanceof Error ? lastErr.message : 'Unable to access microphone on this device.',
  );
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private stream: MediaStream | null = null;

  async start(): Promise<void> {
    this.chunks = [];
    this.stream = await acquireMicrophoneStream();
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
    this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.mediaRecorder.start(250);
  }

  async stop(): Promise<{ base64: string; mimeType: string }> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('Recorder not started'));
        return;
      }
      const recorder = this.mediaRecorder;
      const mime = recorder.mimeType.split(';')[0] || 'audio/webm';
      recorder.onstop = async () => {
        try {
          const blob = new Blob(this.chunks, { type: mime });
          const buffer = await blob.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          let binary = '';
          const chunkSize = 0x8000;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          const base64 = btoa(binary);
          this.cleanup();
          resolve({ base64, mimeType: mime });
        } catch (e) {
          this.cleanup();
          reject(e);
        }
      };
      recorder.stop();
    });
  }

  cleanup() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.mediaRecorder = null;
  }
}

function base64ToInt16Array(base64: string): Int16Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

function float32ToBase64Pcm16(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function downsampleTo16k(buffer: Float32Array, inputRate: number): Float32Array {
  if (inputRate === 16000) return buffer;
  const ratio = inputRate / 16000;
  const newLen = Math.round(buffer.length / ratio);
  const out = new Float32Array(newLen);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < newLen) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    out[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return out;
}

export interface LiveSessionCallbacks {
  onStatus: (status: 'connecting' | 'connected' | 'closed' | 'error', detail?: string) => void;
  onUserTranscript: (text: string) => void;
  onTutorTranscript: (text: string) => void;
  onTutorSpeakingChange: (speaking: boolean) => void;
  onTurnComplete: () => void;
}

export class LiveVoiceClient {
  private session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private nextPlayTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private muted = false;

  async connect(params: {
    token: string;
    model: string;
    initialPrompt?: string;
    callbacks: LiveSessionCallbacks;
  }) {
    const { callbacks } = params;
    callbacks.onStatus('connecting');

    this.outputCtx = new AudioContext({ sampleRate: 24000 });
    this.nextPlayTime = this.outputCtx.currentTime;

    const ai = new GoogleGenAI({
      apiKey: params.token,
      httpOptions: { apiVersion: 'v1beta' },
    });

    this.session = await ai.live.connect({
      model: params.model,
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
      callbacks: {
        onopen: () => {
          callbacks.onStatus('connected');
        },
        onmessage: (msg: LiveServerMessage) => {
          const sc = msg.serverContent;
          if (!sc) return;

          if (sc.interrupted) {
            this.clearPlaybackQueue();
            callbacks.onTutorSpeakingChange(false);
          }

          if (sc.inputTranscription?.text) {
            callbacks.onUserTranscript(sc.inputTranscription.text);
          }

          if (sc.outputTranscription?.text) {
            callbacks.onTutorTranscript(sc.outputTranscription.text);
          }

          if (sc.modelTurn?.parts) {
            for (const part of sc.modelTurn.parts) {
              if (part.inlineData?.data) {
                callbacks.onTutorSpeakingChange(true);
                this.enqueuePcm24k(part.inlineData.data, () => {
                  if (this.activeSources.size === 0) {
                    callbacks.onTutorSpeakingChange(false);
                  }
                });
              }
            }
          }

          if (sc.turnComplete) {
            callbacks.onTurnComplete();
          }
        },
        onerror: (err: ErrorEvent) => {
          callbacks.onStatus('error', err.message || 'Live connection error');
        },
        onclose: (ev: CloseEvent) => {
          callbacks.onStatus('closed', ev.reason || `Code ${ev.code}`);
          this.stopMic();
        },
      },
    });

    await this.startMic();

    if (params.initialPrompt) {
      this.session.sendRealtimeInput({ text: params.initialPrompt });
    }
  }

  private async startMic() {
    this.stream = await acquireMicrophoneStream();

    this.inputCtx = new AudioContext();
    this.source = this.inputCtx.createMediaStreamSource(this.stream);
    this.processor = this.inputCtx.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (event) => {
      if (this.muted || !this.session || !this.inputCtx) return;
      const raw = event.inputBuffer.getChannelData(0);
      const resampled = downsampleTo16k(raw, this.inputCtx.sampleRate);
      const base64 = float32ToBase64Pcm16(resampled);
      this.session.sendRealtimeInput({
        audio: {
          data: base64,
          mimeType: 'audio/pcm;rate=16000',
        },
      });
    };

    this.source.connect(this.processor);
    this.processor.connect(this.inputCtx.destination);
  }

  private enqueuePcm24k(base64Data: string, onEmpty: () => void) {
    if (!this.outputCtx) return;
    if (this.outputCtx.state === 'suspended') {
      void this.outputCtx.resume();
    }
    const int16 = base64ToInt16Array(base64Data);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }
    const audioBuffer = this.outputCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const src = this.outputCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(this.outputCtx.destination);

    const startTime = Math.max(this.outputCtx.currentTime, this.nextPlayTime);
    src.start(startTime);
    this.nextPlayTime = startTime + audioBuffer.duration;
    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
      onEmpty();
    };
  }

  private clearPlaybackQueue() {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore already stopped
      }
    });
    this.activeSources.clear();
    if (this.outputCtx) {
      this.nextPlayTime = this.outputCtx.currentTime;
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  sendText(text: string) {
    this.session?.sendRealtimeInput({ text });
  }

  private stopMic() {
    this.processor?.disconnect();
    this.source?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    void this.inputCtx?.close();
    this.processor = null;
    this.source = null;
    this.stream = null;
    this.inputCtx = null;
  }

  disconnect() {
    this.clearPlaybackQueue();
    this.stopMic();
    try {
      this.session?.close();
    } catch {
      // ignore close errors
    }
    this.session = null;
    void this.outputCtx?.close();
    this.outputCtx = null;
  }
}
