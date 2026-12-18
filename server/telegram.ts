import crypto from 'node:crypto';
import type express from 'express';
import type { MotherTongue, ProficiencyLevel } from './curriculum.js';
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

function handleCommand(
  rawText: string,
  session: TelegramUserSession,
  firstName?: string,
): string | null {
  const cmd = rawText.trim().toLowerCase().split('@')[0];

  if (cmd === '/start') {
    const greetingName = firstName ? ` ${escapeHtml(firstName)}` : '';
    return [
      `👋 <b>Namaste${greetingName}! I am Sophia — Eye Connect AI English Tutor.</b>`,
      '',
      'Tame mane Telegram par <b>Text</b> athva <b>Voice Note</b> 🎙️ mokali shako chho (English, Gujarati, ke Gujlish ma).',
      'Hu tamne natural English reply, grammar fix, Gujarati meaning, ane <b>Voice Note</b> sathe javab aapish!',
      '',
      '<b>Quick Commands:</b>',
      '• /gujarati • /hindi • /english — Helper language',
      '• /beginner • /intermediate • /pro — English level',
      '• /voice_on • /voice_off — Toggle voice note replies',
      '• /reset — Fresh conversation',
      '• /help — Show all commands',
      '',
      '💬 <i>Tell me in English or Gujarati: How was your day today?</i>',
    ].join('\n');
  }

  if (cmd === '/help' || cmd === 'help' || cmd === '/menu') {
    return [
      '👩‍🏫 <b>Sophia — Eye Connect Telegram Tutor</b>',
      '',
      'Send any English, Gujarati, or Gujlish message or <b>Voice Note</b> 🎙️ to practice!',
      '',
      '<b>Commands:</b>',
      '• /gujarati /hindi /english — Change support language',
      '• /beginner /intermediate /pro — Change English level',
      '• /voice_on /voice_off — Toggle Sophia voice note replies',
      '• /reset — Start a fresh conversation',
      '',
      `Current: <b>${escapeHtml(session.level)}</b> | Support: <b>${escapeHtml(session.motherTongue)}</b> | Voice: <b>${session.voiceReplies ? 'ON' : 'OFF'}</b>`,
    ].join('\n');
  }

  if (cmd === '/reset' || cmd === 'reset') {
    session.previousInteractionId = undefined;
    return '🔄 Fresh conversation started! Hello, I am Sophia. What would you like to talk about today?';
  }

  if (cmd === '/gujarati') {
    session.motherTongue = 'gujarati';
    return '✅ Support language set to <b>Gujarati (ગુજરાતી)</b>. હવે તમે અંગ્રેજી અથવા ગુજરાતીમાં વાત કરી શકો છો!';
  }

  if (cmd === '/hindi') {
    session.motherTongue = 'hindi';
    return '✅ Support language set to <b>Hindi (हिन्दी)</b>. अब आप अंग्रेज़ी या हिन्दी में बात कर सकते हैं!';
  }

  if (cmd === '/english') {
    session.motherTongue = 'english';
    return '✅ Support language set to <b>English only</b>. Let us practice!';
  }

  if (cmd === '/beginner') {
    session.level = 'Beginner';
    return '✅ Level updated to <b>Beginner</b>. I will keep sentences simple and supportive!';
  }

  if (cmd === '/intermediate') {
    session.level = 'Intermediate';
    return '✅ Level updated to <b>Intermediate</b>. Let us build smoother everyday fluency!';
  }

  if (cmd === '/pro' || cmd === '/workplace') {
    session.level = 'Workplace Pro';
    return '✅ Level updated to <b>Workplace Pro</b>. Ready for crisp professional English!';
  }

  if (cmd === '/voice_on' || cmd === '/voice on') {
    session.voiceReplies = true;
    return '🔊 Sophia voice note replies turned <b>ON</b>.';
  }

  if (cmd === '/voice_off' || cmd === '/voice off') {
    session.voiceReplies = false;
    return '🔇 Sophia voice note replies turned <b>OFF</b> (text only).';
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
  const speechText = parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
  if (!speechText) return;

  await sendChatAction(params.botToken, params.chatId, 'record_voice');

  const { audioBuffer, mimeType } = await synthesizeSpeech({
    apiKey: params.apiKey,
    text: speechText,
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
  const incomingText = msg.text?.trim();

  if (incomingText) {
    const commandReply = handleCommand(incomingText, session, msg.from?.first_name);
    if (commandReply) {
      await sendTelegramText(config.botToken, chatId, commandReply);
      return;
    }
  }

  const voiceOrAudio = msg.voice || msg.audio;
  const wasAudioInput = Boolean(voiceOrAudio?.file_id);

  if (!incomingText && !wasAudioInput) {
    await sendTelegramText(
      config.botToken,
      chatId,
      '👋 Hi! Please send me a <b>text message</b> or a <b>voice note</b> 🎙️ in English, Gujarati, or Gujlish, and I will help you practice!\n\nTap /help to see options.',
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
  const result = await runTutorChatTurn({
    apiKey,
    message: incomingText,
    audioBase64,
    audioMimeType,
    motherTongue: session.motherTongue,
    level: session.level,
    mode: 'tutor',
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
