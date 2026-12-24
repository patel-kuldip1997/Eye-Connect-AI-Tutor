import crypto from 'node:crypto';
import type express from 'express';
import { LESSONS, type LessonData, type MotherTongue, type ProficiencyLevel } from './curriculum.js';
import {
  resolveApiKey,
  runTutorChatTurn,
  synthesizeSpeech,
  type TutorTurnResult,
} from './gemini.js';

export interface TelegramConfig {
  botToken: string;
  webhookSecret: string;
  defaultMotherTongue: MotherTongue;
  defaultLevel: ProficiencyLevel;
  voiceRepliesDefault: boolean;
}

interface TelegramUserSession {
  previousInteractionId?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  voiceReplies: boolean;
  currentDay: number;
  activeLessonDay?: number;
  activeTopic?: string;
  lastActiveAt: number;
}

interface TelegramMessage {
  message_id?: number;
  chat?: { id?: number | string; type?: string };
  from?: { first_name?: string; username?: string };
  text?: string;
  voice?: { file_id?: string; mime_type?: string; duration?: number };
  audio?: { file_id?: string; mime_type?: string; duration?: number };
}

interface TelegramUpdate {
  update_id?: number;
  message?: TelegramMessage;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DEDUPE_TTL_MS = 10 * 60 * 1000;
const TELEGRAM_TEXT_LIMIT = 4096;

const userSessions = new Map<string, TelegramUserSession>();
const processedUpdateIds = new Map<number, number>();

function normalizeMotherTongue(raw?: string): MotherTongue {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'hindi') return 'hindi';
  if (val === 'english') return 'english';
  return 'gujarati';
}

function normalizeLevel(raw?: string): ProficiencyLevel {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'intermediate') return 'Intermediate';
  if (val === 'workplace pro' || val === 'pro') return 'Workplace Pro';
  return 'Beginner';
}

export function getTelegramConfig(): TelegramConfig {
  return {
    botToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    webhookSecret: (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim(),
    defaultMotherTongue: normalizeMotherTongue(process.env.TELEGRAM_DEFAULT_MOTHER_TONGUE),
    defaultLevel: normalizeLevel(process.env.TELEGRAM_DEFAULT_LEVEL),
    voiceRepliesDefault:
      (process.env.TELEGRAM_VOICE_REPLIES || 'true').trim().toLowerCase() !== 'false',
  };
}

export function getTelegramStatus() {
  const config = getTelegramConfig();
  let hasGeminiKey = false;
  try {
    resolveApiKey();
    hasGeminiKey = true;
  } catch {
    hasGeminiKey = false;
  }

  return {
    configured: Boolean(config.botToken && hasGeminiKey),
    hasBotToken: Boolean(config.botToken),
    hasWebhookSecret: Boolean(config.webhookSecret),
    hasGeminiKey,
    voiceRepliesDefault: config.voiceRepliesDefault,
    defaultMotherTongue: config.defaultMotherTongue,
    defaultLevel: config.defaultLevel,
    activeSessions: userSessions.size,
  };
}

export function verifyTelegramSecretHeader(
  headerValue: string | undefined,
  expectedSecret: string,
): boolean {
  if (!expectedSecret) return true;
  if (!headerValue) return false;
  const expectedBuf = Buffer.from(expectedSecret, 'utf8');
  const receivedBuf = Buffer.from(headerValue.trim(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function pruneMaps(now: number) {
  for (const [id, seenAt] of processedUpdateIds.entries()) {
    if (now - seenAt > DEDUPE_TTL_MS) {
      processedUpdateIds.delete(id);
    }
  }
  for (const [chatId, session] of userSessions.entries()) {
    if (now - session.lastActiveAt > SESSION_TTL_MS) {
      userSessions.delete(chatId);
    }
  }
}

function getOrCreateSession(chatId: string, config: TelegramConfig): TelegramUserSession {
  const now = Date.now();
  pruneMaps(now);
  const existing = userSessions.get(chatId);
  if (existing) {
    existing.lastActiveAt = now;
    return existing;
  }
  const created: TelegramUserSession = {
    motherTongue: config.defaultMotherTongue,
    level: config.defaultLevel,
    voiceReplies: config.voiceRepliesDefault,
    currentDay: 1,
    lastActiveAt: now,
  };
  userSessions.set(chatId, created);
  return created;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function telegramApi(
  botToken: string,
  method: string,
  body?: Record<string, unknown> | FormData,
): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  const url = `https://api.telegram.org/bot${botToken}/${method}`;
  const init: RequestInit = { method: 'POST' };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  const data = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!res.ok || !data.ok) {
    throw new Error(`Telegram ${method} failed (${res.status}): ${data.description || 'Unknown error'}`);
  }
  return data;
}

async function sendChatAction(
  botToken: string,
  chatId: string,
  action: 'typing' | 'record_voice' | 'upload_voice',
): Promise<void> {
  try {
    await telegramApi(botToken, 'sendChatAction', { chat_id: chatId, action });
  } catch {
    // Non-fatal
  }
}

async function sendTelegramText(
  botToken: string,
  chatId: string,
  htmlText: string,
): Promise<void> {
  const text = htmlText.trim().slice(0, TELEGRAM_TEXT_LIMIT);
  if (!text) return;
  await telegramApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  });
}

async function downloadTelegramAudio(
  botToken: string,
  fileId: string,
  fallbackMime = 'audio/ogg',
): Promise<{ audioBase64: string; audioMimeType: string }> {
  const fileInfo = await telegramApi(botToken, 'getFile', { file_id: fileId });
  const filePath = (fileInfo.result as { file_path?: string } | undefined)?.file_path;
  if (!filePath) {
    throw new Error('Telegram getFile did not return file_path');
  }

  const downloadUrl = `https://api.telegram.org/file/bot${botToken}/${filePath}`;
  const fileRes = await fetch(downloadUrl);
  if (!fileRes.ok) {
    throw new Error(`Telegram file download failed (${fileRes.status})`);
  }

  const buf = Buffer.from(await fileRes.arrayBuffer());
  const cleanMime = fallbackMime.split(';')[0].trim().toLowerCase() || 'audio/ogg';

  return {
    audioBase64: buf.toString('base64'),
    audioMimeType: cleanMime,
  };
}

export function formatRoadmapForTelegram(session: TelegramUserSession): string {
  const lines: string[] = [
    '🗺️ <b>Zero-to-Advance English Speaking Roadmap</b>',
    '<i>Step-by-step nana simple topics — tap any /lesson to start!</i>',
    '',
  ];

  const phases: Array<{ heading: string; filter: (d: number) => boolean }> = [
    { heading: '🌱 <b>Phase 1: Zero to Basic</b>', filter: (d) => d <= 4 },
    { heading: '💬 <b>Phase 2: Daily Confidence</b>', filter: (d) => d >= 5 && d <= 6 },
    { heading: '🚀 <b>Phase 3: Intermediate Fluency</b>', filter: (d) => d >= 7 && d <= 9 },
    { heading: '💼 <b>Phase 4: Workplace Pro / Advance</b>', filter: (d) => d >= 10 },
  ];

  for (const phase of phases) {
    lines.push(phase.heading);
    for (const lesson of LESSONS.filter((l) => phase.filter(l.day))) {
      const marker = lesson.day === session.currentDay ? '👉 ' : '• ';
      lines.push(`${marker}/lesson_${lesson.day} — ${escapeHtml(lesson.title)}`);
    }
    lines.push('');
  }

  lines.push(
    '🎯 <b>Practice Any Specific Topic:</b>',
    'Type <code>/topic</code> + topic name (e.g. <code>/topic doctor</code>, <code>/topic market</code>, <code>/topic job interview</code>)',
    '',
    `Current Day: <b>Day ${session.currentDay}</b> | Tap /lesson to start!`,
  );
  return lines.join('\n');
}

export function formatLessonCardForTelegram(
  lesson: LessonData,
  motherTongue: MotherTongue,
): string {
  const lines: string[] = [
    `📘 <b>Day ${lesson.day}/${LESSONS.length}: ${escapeHtml(lesson.title)}</b>`,
    `Level: <b>${escapeHtml(lesson.level)}</b>`,
    '',
    `🧩 <b>Simple Pattern:</b>`,
    `<code>${escapeHtml(lesson.patternFormula)}</code>`,
    '',
    `💡 ${escapeHtml(lesson.patternDescription[motherTongue])}`,
    '',
    '🗣️ <b>Easy Sentences (Listen &amp; Repeat):</b>',
  ];

  lesson.examples.forEach((ex, idx) => {
    lines.push(`${idx + 1}. <b>${escapeHtml(ex.english)}</b>`);
    if (motherTongue !== 'english') {
      lines.push(`   <i>${escapeHtml(ex[motherTongue])}</i>`);
    }
  });

  const firstChallenge = lesson.translations[0];
  lines.push('', '🎯 <b>Your Turn! (Reply by Text or Voice Note 🎙️):</b>');
  if (firstChallenge) {
    lines.push(`"${escapeHtml(firstChallenge.prompt[motherTongue])}"`);
    lines.push('<i>Try saying this in simple English, and Sophia will check &amp; guide you!</i>');
  } else {
    lines.push(escapeHtml(lesson.speakingPrompt.question));
  }

  if (lesson.day < LESSONS.length) {
    lines.push('', `<i>Ready for next topic anytime? Tap /next or /roadmap</i>`);
  }

  return lines.join('\n');
}

function resolveLessonByDay(day: number): LessonData {
  const clamped = Math.max(1, Math.min(LESSONS.length, Math.floor(day)));
  return LESSONS.find((l) => l.day === clamped) || LESSONS[0];
}

function handleCommand(
  rawText: string,
  session: TelegramUserSession,
  firstName?: string,
): {
  replyHtml: string;
  lessonToSpeak?: LessonData;
  topicToStart?: string;
} | null {
  const trimmed = rawText.trim();
  const cmd = trimmed.toLowerCase().split(/\s+/)[0].split('@')[0];
  const arg = trimmed.slice(trimmed.split(/\s+/)[0].length).trim();

  if (cmd === '/start') {
    const greetingName = firstName ? ` ${escapeHtml(firstName)}` : '';
    return {
      replyHtml: [
        `👋 <b>Namaste${greetingName}! I am Sophia — Eye Connect AI English Tutor.</b>`,
        '',
        'Tame bilkul zero (Basic) thi Advance sudhi English boli shako chho — nana ane simple topics sathe!',
        '',
        '<b>Start Here (Choose 1):</b>',
        '• /roadmap — Full Basic-to-Advance 10-Day Path 🗺️',
        '• /lesson — Start today’s simple topic (Day 1) 📘',
        '• /topic — Practice any particular topic (e.g. <code>/topic doctor</code>) 🎯',
        '',
        '<b>Settings:</b> /gujarati • /beginner • /voice_on • /help',
      ].join('\n'),
    };
  }

  if (cmd === '/help' || cmd === 'help' || cmd === '/menu') {
    return {
      replyHtml: [
        '👩‍🏫 <b>Sophia — Basic to Advance English Tutor</b>',
        '',
        '<b>Guided Learning:</b>',
        '• /roadmap — 10-Day Zero-to-Advance course',
        '• /lesson — Open current lesson (or /lesson_1 to /lesson_10)',
        '• /next — Move to the next lesson',
        '• /topic <i>name</i> — Practice any topic (e.g. <code>/topic interview</code>)',
        '',
        '<b>Preferences:</b>',
        '• /gujarati /hindi /english — Support language',
        '• /beginner /intermediate /pro — Difficulty level',
        '• /voice_on /voice_off — Toggle voice note replies',
        '• /reset — Clear current topic & start fresh',
        '',
        `Current: <b>Day ${session.currentDay}</b> | <b>${escapeHtml(session.level)}</b> | Support: <b>${escapeHtml(session.motherTongue)}</b> | Voice: <b>${session.voiceReplies ? 'ON' : 'OFF'}</b>`,
      ].join('\n'),
    };
  }

  if (cmd === '/roadmap' || cmd === '/course' || cmd === '/learn') {
    return { replyHtml: formatRoadmapForTelegram(session) };
  }

  const lessonMatch = /^\/lesson(?:_(\d+))?$/.exec(cmd);
  if (lessonMatch || cmd === '/next') {
    const requestedDay =
      cmd === '/next'
        ? Math.min(LESSONS.length, session.currentDay + 1)
        : lessonMatch?.[1]
          ? Number(lessonMatch[1])
          : arg && /^\d+$/.test(arg)
            ? Number(arg)
            : session.currentDay;

    const lesson = resolveLessonByDay(requestedDay);
    session.currentDay = lesson.day;
    session.activeLessonDay = lesson.day;
    session.activeTopic = undefined;
    session.level = lesson.level;
    session.previousInteractionId = undefined;

    return {
      replyHtml: formatLessonCardForTelegram(lesson, session.motherTongue),
      lessonToSpeak: lesson,
    };
  }

  if (cmd === '/topic') {
    if (!arg) {
      return {
        replyHtml: [
          '🎯 <b>Practice Any Particular Topic!</b>',
          '',
          'Type <code>/topic</code> followed by any situation you want to practice:',
          '• <code>/topic Self introduction</code>',
          '• <code>/topic Doctor clinic visit</code>',
          '• <code>/topic Vegetable market shopping</code>',
          '• <code>/topic Job interview</code>',
          '• <code>/topic Phone call with client</code>',
          '• <code>/topic Ordering food at restaurant</code>',
          '',
          '<i>Or just type in Gujarati: "mane bank ma vaat karvi chhe"</i>',
        ].join('\n'),
      };
    }
    session.activeTopic = arg;
    session.activeLessonDay = undefined;
    session.previousInteractionId = undefined;
    return { replyHtml: '', topicToStart: arg };
  }

  if (cmd === '/reset' || cmd === 'reset') {
    session.previousInteractionId = undefined;
    session.activeLessonDay = undefined;
    session.activeTopic = undefined;
    return {
      replyHtml:
        '🔄 Fresh conversation started! Tap /roadmap for guided lessons, /topic for a specific topic, or send any message to practice.',
    };
  }

  if (cmd === '/gujarati') {
    session.motherTongue = 'gujarati';
    return {
      replyHtml:
        '✅ Support language set to <b>Gujarati (ગુજરાતી)</b>. હવે તમે અંગ્રેજી અથવા ગુજરાતીમાં વાત કરી શકો છો!',
    };
  }

  if (cmd === '/hindi') {
    session.motherTongue = 'hindi';
    return {
      replyHtml:
        '✅ Support language set to <b>Hindi (हिन्दी)</b>. अब आप अंग्रेज़ी या हिन्दी में बात कर सकते हैं!',
    };
  }

  if (cmd === '/english') {
    session.motherTongue = 'english';
    return { replyHtml: '✅ Support language set to <b>English only</b>. Let us practice!' };
  }

  if (cmd === '/beginner') {
    session.level = 'Beginner';
    return {
      replyHtml:
        '✅ Level updated to <b>Beginner</b>. I will keep sentences short, simple, and supportive!',
    };
  }

  if (cmd === '/intermediate') {
    session.level = 'Intermediate';
    return {
      replyHtml:
        '✅ Level updated to <b>Intermediate</b>. Let us build smoother everyday fluency!',
    };
  }

  if (cmd === '/pro' || cmd === '/workplace') {
    session.level = 'Workplace Pro';
    return {
      replyHtml:
        '✅ Level updated to <b>Workplace Pro</b>. Ready for crisp professional English!',
    };
  }

  if (cmd === '/voice_on' || cmd === '/voice on') {
    session.voiceReplies = true;
    return { replyHtml: '🔊 Sophia voice note replies turned <b>ON</b>.' };
  }

  if (cmd === '/voice_off' || cmd === '/voice off') {
    session.voiceReplies = false;
    return { replyHtml: '🔇 Sophia voice note replies turned <b>OFF</b> (text only).' };
  }

  return null;
}

export function formatTutorReplyForTelegram(
  result: TutorTurnResult,
  session: TelegramUserSession,
  wasAudioInput: boolean,
): string {
  const lines: string[] = [];

  if (wasAudioInput && result.userTranscript) {
    lines.push(`🎙️ <b>You said:</b> "${escapeHtml(result.userTranscript)}"`, '');
  }

  lines.push(`👩‍🏫 <b>Sophia:</b> ${escapeHtml(result.reply)}`);
  if (session.motherTongue !== 'english' && result.replyNative) {
    lines.push(`<i>${escapeHtml(result.replyNative)}</i>`);
  }

  if (result.correction?.hasError) {
    const tag = result.correction.ruleTag ? ` (${escapeHtml(result.correction.ruleTag)})` : '';
    lines.push('', `✏️ <b>Grammar Fix${tag}:</b>`);
    if (result.correction.original) {
      lines.push(`❌ <s>${escapeHtml(result.correction.original)}</s>`);
    }
    if (result.correction.corrected) {
      lines.push(`✅ <b>${escapeHtml(result.correction.corrected)}</b>`);
    }
    if (result.correction.explanation) {
      lines.push(`💡 ${escapeHtml(result.correction.explanation)}`);
    }
  } else if (result.nativeTip) {
    lines.push('', `💡 ${escapeHtml(result.nativeTip)}`);
  }

  if (result.betterPhrases?.length) {
    lines.push('', `✨ <b>Natural phrasing:</b> ${escapeHtml(result.betterPhrases[0])}`);
  }

  lines.push('', `📊 <b>Fluency:</b> ${result.fluencyScore}/100`);

  if (result.followUpQuestion) {
    lines.push('', `💬 <b>Next:</b> ${escapeHtml(result.followUpQuestion)}`);
    if (session.motherTongue !== 'english' && result.followUpQuestionNative) {
      lines.push(`<i>${escapeHtml(result.followUpQuestionNative)}</i>`);
    }
  }

  return lines.join('\n');
}

async function sendSpeechAudioAsVoice(params: {
  botToken: string;
  chatId: string;
  apiKey?: string;
  speechText: string;
}): Promise<void> {
  const cleanText = params.speechText.replace(/\s+/g, ' ').trim().slice(0, 1000);
  if (!cleanText) return;

  await sendChatAction(params.botToken, params.chatId, 'record_voice');

  const { audioBuffer, mimeType } = await synthesizeSpeech({
    apiKey: params.apiKey,
    text: cleanText,
    englishVoice: 'en-IN-NeerjaExpressiveNeural',
    gujaratiVoice: 'gu-IN-DhwaniNeural',
    language: 'en-IN',
  });

  const ext = mimeType.includes('wav') ? 'wav' : 'mp3';
  const form = new FormData();
  form.append('chat_id', params.chatId);
  form.append(
    'voice',
    new Blob([new Uint8Array(audioBuffer)], { type: mimeType || 'audio/mpeg' }),
    `sophia-reply.${ext}`,
  );

  await telegramApi(params.botToken, 'sendVoice', form);
}

async function sendSophiaVoiceNote(params: {
  botToken: string;
  chatId: string;
  apiKey: string;
  result: TutorTurnResult;
}): Promise<void> {
  const parts = [params.result.reply];
  if (params.result.correction?.hasError && params.result.correction.corrected) {
    parts.push(`A natural way to say that is: ${params.result.correction.corrected}.`);
  }
  if (params.result.followUpQuestion) {
    parts.push(params.result.followUpQuestion);
  }
  await sendSpeechAudioAsVoice({
    botToken: params.botToken,
    chatId: params.chatId,
    apiKey: params.apiKey,
    speechText: parts.join(' '),
  });
}

function buildScenarioContextForSession(session: TelegramUserSession): string | undefined {
  if (session.activeLessonDay) {
    const lesson = resolveLessonByDay(session.activeLessonDay);
    return `Guided Day ${lesson.day} Lesson (${lesson.level}): "${lesson.title}". Pattern: ${lesson.patternFormula}. Speaking goal: ${lesson.speakingPrompt.question}. Keep replies super encouraging, simple, and give gentle step-by-step corrections.`;
  }
  if (session.activeTopic) {
    return `Focused topic practice on "${session.activeTopic}" at ${session.level} level. Teach small useful phrases for this situation and ask one easy follow-up question.`;
  }
  if (session.level === 'Beginner') {
    return 'Learner is starting from basic zero-to-advance English. Keep English sentences short (5-9 words), warm, and explain clearly in simple mother tongue when needed.';
  }
  return undefined;
}

async function processTelegramMessage(
  config: TelegramConfig,
  updateId: number | undefined,
  msg: TelegramMessage,
): Promise<void> {
  if (typeof updateId === 'number') {
    if (processedUpdateIds.has(updateId)) return;
    processedUpdateIds.set(updateId, Date.now());
  }

  const chatIdRaw = msg.chat?.id;
  if (chatIdRaw === undefined || chatIdRaw === null) return;
  const chatId = String(chatIdRaw);

  const session = getOrCreateSession(chatId, config);
  let incomingText = msg.text?.trim();
  let modeOverride: 'tutor' | 'roleplay' | 'lesson' | undefined;
  let scenarioOverride: string | undefined;

  if (incomingText) {
    const commandResult = handleCommand(incomingText, session, msg.from?.first_name);
    if (commandResult) {
      if (commandResult.topicToStart) {
        modeOverride = 'roleplay';
        scenarioOverride = `Start a friendly step-by-step practice session on the topic: "${commandResult.topicToStart}" for a ${session.level} learner. Give 2-3 very easy, useful starter phrases in English with brief native meaning, and ask ONE simple opening question so the learner replies right away.`;
        incomingText = `I want to practice the topic: ${commandResult.topicToStart}. Please teach me simple sentences and ask me an easy question to start.`;
      } else {
        await sendTelegramText(config.botToken, chatId, commandResult.replyHtml);
        if (commandResult.lessonToSpeak && session.voiceReplies) {
          try {
            const lessonSpeech = commandResult.lessonToSpeak.examples
              .map((ex, i) => `Example ${i + 1}: ${ex.english}`)
              .join(' ');
            let optionalApiKey: string | undefined;
            try {
              optionalApiKey = resolveApiKey();
            } catch {
              optionalApiKey = undefined;
            }
            await sendSpeechAudioAsVoice({
              botToken: config.botToken,
              chatId,
              apiKey: optionalApiKey,
              speechText: `${commandResult.lessonToSpeak.title}. ${lessonSpeech}`,
            });
          } catch (voiceErr) {
            console.warn('Telegram lesson voice note skipped:', voiceErr);
          }
        }
        return;
      }
    }
  }

  const voiceOrAudio = msg.voice || msg.audio;
  const wasAudioInput = Boolean(voiceOrAudio?.file_id);

  if (!incomingText && !wasAudioInput) {
    await sendTelegramText(
      config.botToken,
      chatId,
      '👋 Hi! Please send me a <b>text message</b> or a <b>voice note</b> 🎙️ in English, Gujarati, or Gujlish, and I will help you practice!\n\nTap /roadmap for Basic-to-Advance lessons or /help for options.',
    );
    return;
  }

  await sendChatAction(config.botToken, chatId, 'typing');

  let audioBase64: string | undefined;
  let audioMimeType: string | undefined;

  if (wasAudioInput && voiceOrAudio?.file_id) {
    const downloaded = await downloadTelegramAudio(
      config.botToken,
      voiceOrAudio.file_id,
      voiceOrAudio.mime_type || 'audio/ogg',
    );
    audioBase64 = downloaded.audioBase64;
    audioMimeType = downloaded.audioMimeType;
  }

  const apiKey = resolveApiKey();
  const mode =
    modeOverride ||
    (session.activeLessonDay ? 'lesson' : session.activeTopic ? 'roleplay' : 'tutor');
  const scenarioContext = scenarioOverride || buildScenarioContextForSession(session);

  const result = await runTutorChatTurn({
    apiKey,
    message: incomingText,
    audioBase64,
    audioMimeType,
    motherTongue: session.motherTongue,
    level: session.level,
    mode,
    scenarioContext,
    previousInteractionId: session.previousInteractionId,
  });

  if (result.interactionId) {
    session.previousInteractionId = result.interactionId;
  }

  const htmlReply = formatTutorReplyForTelegram(result, session, wasAudioInput);
  await sendTelegramText(config.botToken, chatId, htmlReply);

  if (session.voiceReplies) {
    try {
      await sendSophiaVoiceNote({
        botToken: config.botToken,
        chatId,
        apiKey,
        result,
      });
    } catch (voiceErr) {
      console.warn('Telegram Sophia voice note skipped:', voiceErr);
    }
  }
}

export async function handleTelegramWebhookEvent(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const config = getTelegramConfig();
  const secretHeader = req.header('x-telegram-bot-api-secret-token');

  if (!verifyTelegramSecretHeader(secretHeader, config.webhookSecret)) {
    res.sendStatus(403);
    return;
  }

  if (!config.botToken) {
    console.error('Telegram webhook called but TELEGRAM_BOT_TOKEN is not configured.');
    res.status(200).json({ ok: true });
    return;
  }

  const update = req.body as TelegramUpdate | undefined;
  if (update?.message) {
    try {
      await processTelegramMessage(config, update.update_id, update.message);
    } catch (err) {
      console.error('Telegram message processing error:', err);
      const chatId = update.message.chat?.id;
      if (chatId !== undefined && chatId !== null) {
        try {
          await sendTelegramText(
            config.botToken,
            String(chatId),
            '⚠️ Sorry, I had a quick hiccup answering that. Please try sending your message again!',
          );
        } catch {
          // Ignore secondary send error
        }
      }
    }
  }

  // Respond after awaiting so Vercel serverless does not freeze mid-flight
  res.status(200).json({ ok: true });
}

export async function handleTelegramSetupWebhook(
  req: express.Request,
  res: express.Response,
): Promise<void> {
  const config = getTelegramConfig();
  if (!config.botToken) {
    res.status(400).json({
      error: 'TELEGRAM_BOT_TOKEN is missing. Add it to your environment variables first.',
    });
    return;
  }

  const bodyUrl = typeof req.body?.webhookUrl === 'string' ? req.body.webhookUrl.trim() : '';
  const proto = req.header('x-forwarded-proto') || req.protocol || 'https';
  const host = req.header('x-forwarded-host') || req.get('host');
  const webhookUrl = bodyUrl || (host ? `${proto}://${host}/api/telegram/webhook` : '');

  if (!webhookUrl || !webhookUrl.startsWith('https://')) {
    res.status(400).json({
      error:
        'Telegram requires a public HTTPS webhook URL (deploy to Vercel first or pass an https:// webhookUrl).',
      webhookUrl,
    });
    return;
  }

  try {
    await telegramApi(config.botToken, 'setWebhook', {
      url: webhookUrl,
      allowed_updates: ['message'],
      ...(config.webhookSecret ? { secret_token: config.webhookSecret } : {}),
    });

    await telegramApi(config.botToken, 'setMyCommands', {
      commands: [
        { command: 'start', description: 'Start chatting with Sophia' },
        { command: 'roadmap', description: '10-Day Basic to Advance path' },
        { command: 'lesson', description: 'Open current daily lesson' },
        { command: 'next', description: 'Go to next lesson' },
        { command: 'topic', description: 'Practice any specific topic' },
        { command: 'help', description: 'Show commands & settings' },
        { command: 'gujarati', description: 'Gujarati support language' },
        { command: 'hindi', description: 'Hindi support language' },
        { command: 'english', description: 'English only mode' },
        { command: 'beginner', description: 'Beginner level' },
        { command: 'intermediate', description: 'Intermediate level' },
        { command: 'pro', description: 'Workplace Pro level' },
        { command: 'voice_on', description: 'Turn ON voice note replies' },
        { command: 'voice_off', description: 'Turn OFF voice note replies' },
        { command: 'reset', description: 'Start fresh conversation' },
      ],
    });

    const me = await telegramApi(config.botToken, 'getMe');
    res.json({
      ok: true,
      webhookUrl,
      bot: me.result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to register Telegram webhook';
    res.status(500).json({ error: message });
  }
}
