import { useCallback, useEffect, useRef, useState } from 'react';

interface UseAudioLevelOptions {
  barCount?: number;
  fftSize?: number;
  smoothingTimeConstant?: number;
}

/**
 * Computes real-time RMS mic level (0..1) and frequency bar levels via Web Audio AnalyserNode.
 */
export function useAudioLevel(options: UseAudioLevelOptions = {}) {
  const { barCount = 20, fftSize = 64, smoothingTimeConstant = 0.72 } = options;

  const [audioLevel, setAudioLevel] = useState(0);
  const [bars, setBars] = useState<number[]>(() => new Array(barCount).fill(0.08));

  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const boundStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const attachStream = useCallback(
    async (stream: MediaStream) => {
      if (boundStreamRef.current === stream && ctxRef.current && analyserRef.current) {
        if (ctxRef.current.state === 'suspended') {
          await ctxRef.current.resume();
        }
        return;
      }

      sourceRef.current?.disconnect();
      void ctxRef.current?.close();

      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = fftSize;
      analyser.smoothingTimeConstant = smoothingTimeConstant;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      ctxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
      boundStreamRef.current = stream;
    },
    [fftSize, smoothingTimeConstant],
  );

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAudioLevel(0);
    setBars(new Array(barCount).fill(0.08));
  }, [barCount]);

  const startMeter = useCallback(
    (onSample?: (rms: number) => void) => {
      const analyser = analyserRef.current;
      if (!analyser) return;

      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Float32Array(analyser.fftSize);

      const tick = () => {
        if (!analyserRef.current) return;

        analyser.getByteFrequencyData(freqData);
        const nextBars: number[] = [];
        for (let i = 0; i < barCount; i++) {
          const binIdx = Math.min(freqData.length - 1, Math.floor((i / barCount) * freqData.length));
          const normalized = freqData[binIdx] / 255;
          nextBars.push(Math.max(0.08, Math.min(1, normalized * 1.45)));
        }
        setBars(nextBars);

        analyser.getFloatTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          sumSq += timeData[i] * timeData[i];
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        // Normalize typical voice RMS (~0.01..0.25) into smooth 0..1 visual scale
        const scaled = Math.min(1, rms * 4.5);
        setAudioLevel(scaled);
        onSample?.(rms);

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [barCount],
  );

  const cleanup = useCallback(() => {
    stopMeter();
    sourceRef.current?.disconnect();
    sourceRef.current = null;
    analyserRef.current = null;
    boundStreamRef.current = null;
    void ctxRef.current?.close();
    ctxRef.current = null;
  }, [stopMeter]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    audioLevel,
    bars,
    attachStream,
    startMeter,
    stopMeter,
    cleanup,
  };
}
