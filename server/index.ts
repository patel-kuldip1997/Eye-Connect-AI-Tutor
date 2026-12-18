import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { generate as generateSelfSigned } from 'selfsigned';
import {
  COMMON_FIX_DRILLS,
  DAILY_PHRASES,
  LESSONS,
  PRONUNCIATION_DRILLS,
  ROLEPLAY_SCENARIOS,
  STIMULER_PROMPTS,
} from './curriculum.js';
import {
  analyzeSpeechStimuler,
  evaluateShadowingAudio,
  evaluateTranslation,
  FAST_TEXT_MODEL,
  generateCustomLesson,
  getVoiceLibraryCatalog,
  LIVE_MODEL,
  mintLiveEphemeralToken,
  prewarmTtsVoice,
  quickCheckUtterance,
  resolveApiKey,
  runTutorChatTurn,
  streamTutorChatTurn,
  STT_MODEL,
  suggestReplyHints,
  synthesizeSpeech,
  TEXT_MODEL,
  transcribeAudioChunk,
  TTS_MODEL,
} from './gemini.js';
import {
  getTelegramStatus,
  handleTelegramSetupWebhook,
  handleTelegramWebhookEvent,
} from './telegram.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '15mb' }));

function getHeaderKey(req: express.Request): string | undefined {
  const val = req.header('x-gemini-api-key');
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
}

app.get('/api/health', (req, res) => {
  const envKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const hasServerKey = Boolean(envKey && envKey !== 'your_gemini_api_key_here');
  res.json({
    ok: true,
    provider: 'Google Gemini Only',
    hasServerKey,
    models: {
      fast: FAST_TEXT_MODEL,
      text: TEXT_MODEL,
      stt: STT_MODEL,
      tts: TTS_MODEL,
      live: LIVE_MODEL,
    },
  });
});

app.get('/api/telegram/status', (_req, res) => {
  res.json(getTelegramStatus());
});

app.post('/api/telegram/setup', handleTelegramSetupWebhook);
app.post('/api/telegram/webhook', handleTelegramWebhookEvent);

app.get('/api/curriculum', (_req, res) => {
  res.json({
    lessons: LESSONS,
    roleplays: ROLEPLAY_SCENARIOS,
    stimulerPrompts: STIMULER_PROMPTS,
    dailyPhrases: DAILY_PHRASES,
    pronunciationDrills: PRONUNCIATION_DRILLS,
    commonFixDrills: COMMON_FIX_DRILLS,
  });
});

app.post('/api/live/token', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      motherTongue = 'gujarati',
      level = 'Beginner',
      mode = 'tutor',
      scenarioContext,
      voiceName = 'Kore',
    } = req.body || {};

    const result = await mintLiveEphemeralToken({
      apiKey,
      motherTongue,
      level,
      mode,
      scenarioContext,
      voiceName,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create Gemini Live token';
    res.status(400).json({ error: message });
  }
});

app.post('/api/tutor/turn', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      message,
      audioBase64,
      audioMimeType,
      motherTongue = 'gujarati',
      level = 'Beginner',
      mode = 'tutor',
      scenarioContext,
      previousInteractionId,
    } = req.body || {};

    if (!message && !audioBase64) {
      res.status(400).json({ error: 'Provide message text or recorded audio.' });
      return;
    }

    const result = await runTutorChatTurn({
      apiKey,
      message,
      audioBase64,
      audioMimeType,
      motherTongue,
      level,
      mode,
      scenarioContext,
      previousInteractionId,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini tutor request failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/tutor/turn-stream', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      message,
      audioBase64,
      audioMimeType,
      motherTongue = 'gujarati',
      level = 'Beginner',
      mode = 'tutor',
      languageMode = 'auto',
      scenarioContext,
      previousInteractionId,
    } = req.body || {};

    if (!message && !audioBase64) {
      res.status(400).json({ error: 'Provide message text or recorded audio.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const abortController = new AbortController();
    // Pre-warm Gujarat voice cache in parallel while LLM streams so /api/tts has 0ms lookup overhead
    void prewarmTtsVoice(apiKey, 'gujarat-regional');
    // Use res.on('close') so finishing the POST body stream does not abort SSE prematurely
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const result = await streamTutorChatTurn({
      apiKey,
      message,
      audioBase64,
      audioMimeType,
      motherTongue,
      level,
      mode,
      languageMode,
      scenarioContext,
      previousInteractionId,
      signal: abortController.signal,
      onPartial: (partial) => {
        if (!abortController.signal.aborted && !res.writableEnded) {
          res.write(`event: partial\ndata: ${JSON.stringify(partial)}\n\n`);
        }
      },
    });

    if (!abortController.signal.aborted && !res.writableEnded) {
      res.write(`event: done\ndata: ${JSON.stringify(result)}\n\n`);
    }
    if (!res.writableEnded) {
      res.end();
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Streaming tutor failed';
    if (!res.headersSent) {
      res.status(500).json({ error: errMsg });
    } else {
      res.write(`event: error\ndata: ${JSON.stringify({ error: errMsg })}\n\n`);
      res.end();
    }
  }
});

app.post('/api/tutor/quick-check', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const { utterance, motherTongue = 'gujarati', level = 'Beginner' } = req.body || {};
    if (!utterance || typeof utterance !== 'string' || utterance.trim().length < 4) {
      res.status(400).json({ error: 'Provide a spoken utterance to check.' });
      return;
    }
    const result = await quickCheckUtterance({
      apiKey,
      utterance: utterance.trim(),
      motherTongue,
      level,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Quick check failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/tutor/hint', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const { question, motherTongue = 'gujarati', level = 'Beginner' } = req.body || {};
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'Provide the current question.' });
      return;
    }
    const result = await suggestReplyHints({
      apiKey,
      question,
      motherTongue,
      level,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not generate hints';
    res.status(500).json({ error: message });
  }
});

app.post('/api/lesson/evaluate-translation', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      sourcePrompt,
      expectedMeaning,
      userAnswer,
      audioBase64,
      audioMimeType,
      motherTongue = 'gujarati',
      level = 'Beginner',
    } = req.body || {};

    if (!sourcePrompt || (!userAnswer && !audioBase64)) {
      res.status(400).json({ error: 'Missing sourcePrompt or learner answer.' });
      return;
    }

    const result = await evaluateTranslation({
      apiKey,
      sourcePrompt,
      expectedMeaning,
      userAnswer,
      audioBase64,
      audioMimeType,
      motherTongue,
      level,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to evaluate translation';
    res.status(500).json({ error: message });
  }
});

app.post('/api/lesson/generate', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const { topic, level = 'Beginner', motherTongue = 'gujarati' } = req.body || {};

    if (!topic || typeof topic !== 'string') {
      res.status(400).json({ error: 'Provide a lesson topic.' });
      return;
    }

    const lesson = await generateCustomLesson({
      apiKey,
      topic: topic.trim(),
      level,
      motherTongue,
    });
    res.json({ lesson });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate custom lesson';
    res.status(500).json({ error: message });
  }
});

app.post('/api/stimuler/analyze', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      promptTitle,
      promptText,
      durationSeconds,
      transcriptText,
      audioBase64,
      audioMimeType,
      motherTongue = 'gujarati',
      level = 'Intermediate',
    } = req.body || {};

    if (!promptText || (!transcriptText && !audioBase64)) {
      res.status(400).json({ error: 'Provide recorded audio or spoken text to analyze.' });
      return;
    }

    const result = await analyzeSpeechStimuler({
      apiKey,
      promptTitle: promptTitle || 'Impromptu Speaking',
      promptText,
      durationSeconds,
      transcriptText,
      audioBase64,
      audioMimeType,
      motherTongue,
      level,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Speech analysis failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/pronunciation/evaluate', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const {
      targetSentence,
      focusArea = 'Clarity & Rhythm',
      typedAttempt,
      audioBase64,
      audioMimeType,
      motherTongue = 'gujarati',
      level = 'Beginner',
    } = req.body || {};

    if (!targetSentence || (!typedAttempt && !audioBase64)) {
      res.status(400).json({ error: 'Provide targetSentence and audio or text attempt.' });
      return;
    }

    const result = await evaluateShadowingAudio({
      apiKey,
      targetSentence,
      focusArea,
      typedAttempt,
      audioBase64,
      audioMimeType,
      motherTongue,
      level,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Pronunciation check failed';
    res.status(500).json({ error: message });
  }
});

app.post('/api/stt', async (req, res) => {
  try {
    const apiKey = resolveApiKey(getHeaderKey(req));
    const { audioBase64, audioMimeType = 'audio/webm', languageHint = 'auto' } = req.body || {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Provide recorded audio.' });
      return;
    }
    const result = await transcribeAudioChunk({
      apiKey,
      audioBase64,
      audioMimeType,
      languageHint,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Speech-to-text failed';
    res.status(500).json({ error: message });
  }
});

app.get('/api/voices', (_req, res) => {
  res.json(getVoiceLibraryCatalog());
});

app.post('/api/tts', async (req, res) => {
  try {
    let apiKey: string | undefined;
    try {
      apiKey = resolveApiKey(getHeaderKey(req));
    } catch {
      apiKey = undefined;
    }

    const { text, voice, gujaratiVoice, englishVoice, language, style } = req.body || {};
    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Provide text to synthesize.' });
      return;
    }

    const { audioBuffer, mimeType } = await synthesizeSpeech({
      apiKey,
      text: text.slice(0, 1200),
      voice,
      gujaratiVoice,
      englishVoice,
      language,
      style,
    });
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', audioBuffer.length);
    res.send(audioBuffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS failed';
    res.status(500).json({ error: message });
  }
});

if (!process.env.VERCEL) {
  const distPath = path.resolve(__dirname, '../dist');
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

const HTTPS_PORT = Number(process.env.HTTPS_PORT || 3443);

function getLanIpv4Addresses(): string[] {
  const ips: string[] = [];
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        ips.push(entry.address);
      }
    }
  }
  return ips;
}

async function startHttpsCompanionServer() {
  const isManagedCloud = Boolean(
    process.env.RENDER ||
      process.env.RAILWAY_ENVIRONMENT ||
      process.env.FLY_APP_NAME ||
      process.env.VERCEL,
  );
  if (isManagedCloud || process.env.DISABLE_HTTPS === 'true' || HTTPS_PORT <= 0) return;
  try {
    const lanIps = getLanIpv4Addresses();
    const altNames: Array<{ type: 2 | 7; value?: string; ip?: string }> = [
      { type: 2, value: 'localhost' },
      { type: 7, ip: '127.0.0.1' },
      ...lanIps.map((ip) => ({ type: 7 as const, ip })),
    ];

    const pems = await generateSelfSigned([{ name: 'commonName', value: 'Eye Connect Local' }], {
      algorithm: 'sha256',
      keySize: 2048,
      extensions: [{ name: 'subjectAltName', altNames }],
    });

    const httpsServer = https.createServer({ key: pems.private, cert: pems.cert }, app);
    httpsServer.on('error', (err) => {
      console.warn(`HTTPS LAN server skipped on port ${HTTPS_PORT}:`, err.message);
    });
    httpsServer.listen(HTTPS_PORT, '0.0.0.0', () => {
      console.log(`Eye Connect HTTPS ready for other devices on https://localhost:${HTTPS_PORT}`);
      for (const ip of lanIps) {
        console.log(`  -> LAN device URL (Mic allowed): https://${ip}:${HTTPS_PORT}`);
      }
    });
  } catch (err) {
    console.warn('Could not start HTTPS companion server:', err);
  }
}

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eye Connect (Gemini-only) server running on http://localhost:${PORT}`);
    try {
      const envKey = resolveApiKey();
      void prewarmTtsVoice(envKey, 'gujarat-regional');
    } catch {
      // Key may be supplied via UI header instead of .env
    }
  });

  void startHttpsCompanionServer();
}

export default app;
