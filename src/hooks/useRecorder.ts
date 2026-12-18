import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioLevel } from './useAudioLevel';
import { acquireMicrophoneStream } from '../lib/audio';

export interface RecordedAudio {
  base64: string;
  mimeType: string;
  durationMs: number;
  stoppedAtMs: number;
  hasSpeech: boolean;
  peakRms: number;
}

interface UseRecorderOptions {
  silenceDurationMs?: number;
  silenceThreshold?: number;
  timesliceMs?: number;
  onAutoStop?: (audio: RecordedAudio) => void;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function useRecorder(options: UseRecorderOptions = {}) {
  const {
    silenceDurationMs = 750,
    silenceThreshold = 0.025,
    timesliceMs = 150,
    onAutoStop,
  } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [micWarm, setMicWarm] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const stoppingRef = useRef(false);
  const startedAtRef = useRef<number>(0);
  const stoppedAtRef = useRef<number>(0);
  const speechDetectedRef = useRef<boolean>(false);
  const consecutiveSpeechFramesRef = useRef<number>(0);
  const peakRmsRef = useRef<number>(0);
  const lastSoundAtRef = useRef<number>(0);
  const stopResolverRef = useRef<((audio: RecordedAudio) => void) | null>(null);
  const onAutoStopRef = useRef(onAutoStop);

  onAutoStopRef.current = onAutoStop;

  const {
    audioLevel,
    bars,
    attachStream,
    startMeter,
    stopMeter,
    cleanup: cleanupMeter,
  } = useAudioLevel({ barCount: 20 });

  const ensureWarmMic = useCallback(async () => {
    const existing = streamRef.current;
    if (existing && existing.getAudioTracks().some((t) => t.readyState === 'live')) {
      await attachStream(existing);
      return existing;
    }

    const stream = await acquireMicrophoneStream();
    streamRef.current = stream;
    await attachStream(stream);
    setMicWarm(true);
    return stream;
  }, [attachStream]);

  const stopRecording = useCallback(async (): Promise<RecordedAudio | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive' || stoppingRef.current) {
      stopMeter();
      setIsRecording(false);
      return null;
    }
    stoppingRef.current = true;
    stoppedAtRef.current = performance.now();
    return new Promise<RecordedAudio>((resolve) => {
      stopResolverRef.current = resolve;
      recorder.stop();
    });
  }, [stopMeter]);

  const startRecording = useCallback(
    async (enableVad = true) => {
      if (
        stoppingRef.current ||
        (recorderRef.current && recorderRef.current.state === 'recording')
      ) {
        return;
      }

      const stream = await ensureWarmMic();
      chunksRef.current = [];
      speechDetectedRef.current = false;
      consecutiveSpeechFramesRef.current = 0;
      peakRmsRef.current = 0;
      startedAtRef.current = performance.now();
      lastSoundAtRef.current = performance.now();

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/mp4';

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stopMeter();
        setIsRecording(false);
        const stoppedAtMs = stoppedAtRef.current || performance.now();
        const durationMs = Math.round(stoppedAtMs - startedAtRef.current);
        const cleanMime = (recorder.mimeType || mimeType).split(';')[0] || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: cleanMime });
        const buffer = await blob.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const hasSpeech =
          (speechDetectedRef.current || peakRmsRef.current >= silenceThreshold) &&
          durationMs >= 450 &&
          bytes.length > 800;

        const result: RecordedAudio = {
          base64: bytesToBase64(bytes),
          mimeType: cleanMime,
          durationMs,
          stoppedAtMs,
          hasSpeech,
          peakRms: peakRmsRef.current,
        };
        stoppingRef.current = false;
        recorderRef.current = null;

        if (stopResolverRef.current) {
          const resolve = stopResolverRef.current;
          stopResolverRef.current = null;
          resolve(result);
        } else {
          onAutoStopRef.current?.(result);
        }
      };

      recorder.start(timesliceMs);
      setIsRecording(true);

      startMeter((rms) => {
        const rec = recorderRef.current;
        if (!rec || rec.state !== 'recording' || stoppingRef.current) return;

        if (rms > peakRmsRef.current) peakRmsRef.current = rms;
        const now = performance.now();

        if (rms > silenceThreshold) {
          consecutiveSpeechFramesRef.current += 1;
          // Require 4 sustained speech frames (~65ms) so tiny mic clicks do not arm VAD prematurely
          if (consecutiveSpeechFramesRef.current >= 4) {
            speechDetectedRef.current = true;
          }
          lastSoundAtRef.current = now;
        } else {
          consecutiveSpeechFramesRef.current = 0;
          if (
            enableVad &&
            speechDetectedRef.current &&
            now - lastSoundAtRef.current >= silenceDurationMs
          ) {
            stoppingRef.current = true;
            stoppedAtRef.current = now;
            rec.stop();
          }
        }
      });
    },
    [ensureWarmMic, silenceDurationMs, silenceThreshold, startMeter, stopMeter, timesliceMs],
  );

  const releaseMic = useCallback(() => {
    stoppingRef.current = false;
    stopResolverRef.current = null;
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    cleanupMeter();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMicWarm(false);
    setIsRecording(false);
  }, [cleanupMeter]);

  useEffect(() => {
    return () => {
      releaseMic();
    };
  }, [releaseMic]);

  return {
    isRecording,
    micWarm,
    audioLevel,
    bars,
    ensureWarmMic,
    startRecording,
    stopRecording,
    releaseMic,
  };
}
