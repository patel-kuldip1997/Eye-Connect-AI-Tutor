import { GoogleGenAI, Modality } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import type { MotherTongue, ProficiencyLevel } from './curriculum.js';

export const TEXT_MODEL = 'gemini-3.8-flash';
export const FAST_TEXT_MODEL = 'gemini-3.5-flash-lite';
export const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const STT_MODEL = 'gemini-transcribe-1';
export const LIVE_MODEL = 'gemini-4-live';

export const TEXT_MODEL_FALLBACKS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3-flash-preview',
] as const;

export const FAST_MODEL_FALLBACKS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-3-flash-preview',
] as const;

const modelCooldowns = new Map<string, number>();
const MODEL_COOLDOWN_MS = 60_000;

const WEB_SEARCH_INTENT_REGEX =
  /\b(search|google|latest|today|current|currently|news|weather|temperature|forecast|price|cost|rate|stock|crypto|bitcoin|score|match|live|who is|who was|what is|what are|when is|when did|where is|how much|how many|capital of|president|prime minister|ceo|meaning of|history of|explain|compare|difference between|best|top \d+|2024|2025|2026|2027|aaje|samachar|bhav|kon chhe|shu chhe|ketla|kya chhe|tarikh)\b|[\u0A80-\u0AFF]*(સમાચાર|હવામાન|ભાવ|આજ|કોણ|ક્યારે|ક્યાં|કેટલા|માહિતી|શોધ|ગૂગલ)/i;

/**
 * Enables live Google Search grounding only when the user's text explicitly
 * asks for real-world/current knowledge, keeping voice & casual English chat ultra-fast.
 */
export function shouldUseWebSearch(message?: string): boolean {
  if (!message) return false;
  const trimmed = message.trim();
  if (!trimmed) return false;
  return WEB_SEARCH_INTENT_REGEX.test(trimmed);
}

function generationConfigForModel(model: string): { thinking_level: 'minimal' } | undefined {
  // Only flash-lite models support THINKING_LEVEL_MINIMAL; other models use their supported default.
  return /flash-lite/i.test(model) ? { thinking_level: 'minimal' } : undefined;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function getOrderedHealthyModels(models: readonly string[]): string[] {
  const now = Date.now();
  const healthy: string[] = [];
  const cooled: string[] = [];
  for (const model of models) {
    const until = modelCooldowns.get(model) || 0;
    if (until > now) cooled.push(model);
    else {
      if (until) modelCooldowns.delete(model);
      healthy.push(model);
    }
  }
  return healthy.length > 0 ? [...healthy, ...cooled] : [...models];
}

function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /\b(429|500|502|503|504|404)\b|high demand|overloaded|unavailable|temporarily|resource_exhausted|quota|not found|timed out/i.test(
    msg,
  );
}

async function withModelFallback<T>(
  models: readonly string[],
  fn: (model: string) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  const ordered = getOrderedHealthyModels(models);
  let lastError: unknown;
  for (let i = 0; i < ordered.length; i += 1) {
    if (signal?.aborted) {
      throw new Error('Request aborted');
    }
    const model = ordered[i];
    try {
      const result = await fn(model);
      modelCooldowns.delete(model);
      return result;
    } catch (err) {
      lastError = err;
      if (isRetryableModelError(err)) {
        modelCooldowns.set(model, Date.now() + MODEL_COOLDOWN_MS);
      }
      const isLast = i === ordered.length - 1;
      if (isLast || !isRetryableModelError(err) || signal?.aborted) {
        throw err;
      }
      const nextModel = ordered[i + 1];
      console.warn(
        `Gemini model "${model}" unavailable (60s cooldown), switching to "${nextModel}":`,
        err instanceof Error ? err.message : String(err),
      );
    }
  }
  throw lastError;
}

export function resolveApiKey(headerKey?: string): string {
  const candidate = (headerKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!candidate || candidate === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is missing. Add your Gemini API key in .env or Settings.');
  }
  return candidate;
}

function getClient(apiKey: string, apiVersion: 'v1' | 'v1beta' = 'v1') {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion },
  });
}

function parseJsonOutput<T>(raw: string | null | undefined): T {
  const text = (raw || '{}')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(text) as T;
}

function languageLabel(motherTongue: MotherTongue): string {
  if (motherTongue === 'gujarati') return 'Gujarati (ગુજરાતી)';
  if (motherTongue === 'hindi') return 'Hindi (हिन्दी)';
  return 'simple clear English';
}

export function buildEyeConnectSystemInstruction(params: {
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  mode: 'tutor' | 'roleplay' | 'lesson';
  scenarioContext?: string;
}): string {
  const lang = languageLabel(params.motherTongue);
  const supportNote =
    params.motherTongue === 'english'
      ? 'Keep explanations in simple, encouraging English suitable for learners.'
      : `The learner's mother tongue is ${lang}. They may occasionally speak or type code-mixed words (e.g., Gujlish/Hinglish) or ask doubts in ${lang}. Understand them warmly, encourage them to express the idea in natural English, and give brief helpful clarifications in ${lang} when needed.`;

  const modeNote =
    params.mode === 'roleplay'
      ? `You are Sophia, playing a live interactive roleplay scene: ${params.scenarioContext || 'everyday English conversation'}. Stay in character, react naturally to the learner's answer, gently fix any glaring English mistake in 1 quick phrase if needed, and ALWAYS end with ONE clear follow-up question so the learner keeps answering.`
      : params.mode === 'lesson'
        ? `You are Sophia, guiding an interactive Eye Connect 20-minute spoken English practice session (${params.scenarioContext || 'daily fluency'}). React warmly to the learner's answer, gently correct any grammar or word-choice mistake, and ALWAYS ask ONE clear follow-up question to keep the conversation going.`
        : `You are Sophia, a smart 24/7 Eye Connect AI Spoken English Tutor & helpful assistant. ALWAYS answer whatever the user asks — whether it is English practice, grammar doubts, daily chat, general knowledge, or current live facts (use Google Search grounding when helpful). Follow this 3-step rhythm every turn: (1) Directly and warmly answer what the user asked, (2) If they made any English grammar or phrasing mistake, gently give the natural English version in one short sentence, and (3) End with ONE short, relevant follow-up question.`;

  return `${modeNote}
Learner Proficiency Level: ${params.level}.
${supportNote}
STRICT LANGUAGE RULE: Only understand and respond in English, Gujarati (ગુજરાતી), or Hindi (हिन्दी). Never output Chinese, Japanese, Korean, Arabic, or any other language or script.
Keep every turn concise (2-4 sentences total) and build real-world speaking confidence.`;
}

export async function mintLiveEphemeralToken(params: {
  apiKey: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  mode: 'tutor' | 'roleplay';
  scenarioContext?: string;
  voiceName?: string;
}) {
  const client = getClient(params.apiKey, 'v1beta');
  const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();
  const systemInstruction = buildEyeConnectSystemInstruction({
    motherTongue: params.motherTongue,
    level: params.level,
    mode: params.mode,
    scenarioContext: params.scenarioContext,
  });

  const strippedVoice = (params.voiceName || '').replace(/^gemini:/, '');
  const prebuiltLiveVoice = ['Kore', 'Aoede', 'Puck', 'Charon'].includes(strippedVoice)
    ? strippedVoice
    : /Prabhat|Niranjan/i.test(strippedVoice)
      ? 'Puck'
      : 'Kore';

  const token = await client.authTokens.create({
    config: {
      uses: 1,
      expireTime,
      newSessionExpireTime,
      liveConnectConstraints: {
        model: LIVE_MODEL,
        config: {
          sessionResumption: {},
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: prebuiltLiveVoice,
              },
            },
          },
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
        },
      },
    },
  });

  return {
    token: token.name,
    model: LIVE_MODEL,
    expireTime,
  };
}

export interface TutorTurnResult {
  interactionId: string;
  userTranscript: string;
  reply: string;
  replyNative: string;
  nativeTip: string;
  fluencyScore: number;
  correction: {
    hasError: boolean;
    original: string;
    corrected: string;
    wrong?: string;
    right?: string;
    explanation: string;
    explanation_gu?: string;
    ruleTag: string;
  };
  betterPhrases: string[];
  followUpQuestion: string;
  followUpQuestionNative: string;
}

export async function runTutorChatTurn(params: {
  apiKey: string;
  message?: string;
  audioBase64?: string;
  audioMimeType?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  mode: 'tutor' | 'roleplay' | 'lesson';
  scenarioContext?: string;
  previousInteractionId?: string;
}): Promise<TutorTurnResult> {
  const client = getClient(params.apiKey, 'v1');
  const systemInstruction = buildEyeConnectSystemInstruction({
    motherTongue: params.motherTongue,
    level: params.level,
    mode: params.mode,
    scenarioContext: params.scenarioContext,
  });

  const inputParts: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; data: string; mime_type: string }
  > = [];

  const instructionPrompt = params.audioBase64
    ? `Listen to the learner's spoken audio carefully. Transcribe accurately (even if they have an Indian accent or mix ${languageLabel(params.motherTongue)} words), respond naturally as Eye Connect, and evaluate their English grammar & naturalness.`
    : `Evaluate the learner's English message and reply naturally as Eye Connect.`;

  inputParts.push({
    type: 'text',
    text: params.message
      ? `${instructionPrompt}\n\nLearner message: "${params.message}"`
      : instructionPrompt,
  });

  if (params.audioBase64) {
    inputParts.push({
      type: 'audio',
      data: params.audioBase64,
      mime_type: params.audioMimeType || 'audio/webm',
    });
  }

  const schema = {
    type: 'object',
    properties: {
      userTranscript: {
        type: 'string',
        description: 'Exact transcript of what the learner typed or spoke.',
      },
      reply: {
        type: 'string',
        description: 'Eye Connect conversational reply in friendly spoken English (1-2 sentences).',
      },
      replyNative: {
        type: 'string',
        description:
          params.motherTongue === 'english'
            ? 'Empty string.'
            : `Exact natural translation of reply into ${languageLabel(params.motherTongue)}.`,
      },
      nativeTip: {
        type: 'string',
        description: `Short encouraging tip or explanation in ${languageLabel(params.motherTongue)}.`,
      },
      fluencyScore: {
        type: 'integer',
        description: 'Fluency and grammar quality score from 0 to 100.',
      },
      correction: {
        type: 'object',
        properties: {
          hasError: { type: 'boolean' },
          original: { type: 'string' },
          corrected: { type: 'string' },
          explanation: { type: 'string' },
          ruleTag: { type: 'string' },
        },
        required: ['hasError', 'original', 'corrected', 'explanation', 'ruleTag'],
      },
      betterPhrases: {
        type: 'array',
        items: { type: 'string' },
        description: '1-2 more natural everyday ways to express the same thought.',
      },
      followUpQuestion: {
        type: 'string',
        description: 'One short engaging question to keep the learner speaking.',
      },
      followUpQuestionNative: {
        type: 'string',
        description:
          params.motherTongue === 'english'
            ? 'Empty string.'
            : `Exact natural translation of followUpQuestion into ${languageLabel(params.motherTongue)}.`,
      },
    },
    required: [
      'userTranscript',
      'reply',
      'replyNative',
      'nativeTip',
      'fluencyScore',
      'correction',
      'betterPhrases',
      'followUpQuestion',
      'followUpQuestionNative',
    ],
  };

  const needsSearch = shouldUseWebSearch(params.message);
  const candidateModels = needsSearch ? TEXT_MODEL_FALLBACKS : FAST_MODEL_FALLBACKS;

  const createInteraction = (model: string, usePrevId: boolean, useSearch: boolean) => {
    const generationConfig = generationConfigForModel(model);
    return withTimeout(
      client.interactions.create({
        model,
        input: inputParts,
        system_instruction: systemInstruction,
        ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
        ...(generationConfig ? { generation_config: generationConfig } : {}),
        ...(usePrevId && params.previousInteractionId
          ? { previous_interaction_id: params.previousInteractionId }
          : {}),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      }),
      useSearch ? 12_000 : 10_000,
      `Gemini ${model}`,
    );
  };

  const interaction = await withModelFallback(candidateModels, async (model) => {
    try {
      return await createInteraction(model, Boolean(params.previousInteractionId), needsSearch);
    } catch (firstErr) {
      if (params.previousInteractionId) {
        try {
          return await createInteraction(model, false, needsSearch);
        } catch {
          if (needsSearch) return await createInteraction(model, false, false);
          throw firstErr;
        }
      }
      if (needsSearch && !isRetryableModelError(firstErr)) {
        return await createInteraction(model, false, false);
      }
      throw firstErr;
    }
  });

  const parsed = parseJsonOutput<Omit<TutorTurnResult, 'interactionId'>>(interaction.output_text);
  return {
    interactionId: interaction.id,
    ...parsed,
  };
}

export async function evaluateTranslation(params: {
  apiKey: string;
  sourcePrompt: string;
  expectedMeaning: string;
  userAnswer?: string;
  audioBase64?: string;
  audioMimeType?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
}) {
  const client = getClient(params.apiKey, 'v1');
  const lang = languageLabel(params.motherTongue);

  const inputParts: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; data: string; mime_type: string }
  > = [
    {
      type: 'text',
      text: `You are Eye Connect evaluating a spoken-English translation exercise for a ${params.level} learner.
Source prompt shown to learner: "${params.sourcePrompt}"
Reference meaning in English: "${params.expectedMeaning}"
${params.userAnswer ? `Learner's English attempt: "${params.userAnswer}"` : 'Listen to the learner audio for their English attempt.'}

Accept any grammatically valid natural English sentence that expresses the same meaning (do not require word-for-word match). Provide gentle feedback in English and a brief explanation in ${lang}.`,
    },
  ];

  if (params.audioBase64) {
    inputParts.push({
      type: 'audio',
      data: params.audioBase64,
      mime_type: params.audioMimeType || 'audio/webm',
    });
  }

  const schema = {
    type: 'object',
    properties: {
      isCorrect: { type: 'boolean' },
      score: { type: 'integer' },
      userTranscript: { type: 'string' },
      correctedSentence: { type: 'string' },
      feedback: { type: 'string' },
      nativeExplanation: { type: 'string' },
      naturalAlternative: { type: 'string' },
    },
    required: [
      'isCorrect',
      'score',
      'userTranscript',
      'correctedSentence',
      'feedback',
      'nativeExplanation',
      'naturalAlternative',
    ],
  };

  const interaction = await withModelFallback(FAST_MODEL_FALLBACKS, (model) =>
    client.interactions.create({
      model,
      input: inputParts,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  );

  return parseJsonOutput(interaction.output_text);
}


export async function generateCustomLesson(params: {
  apiKey: string;
  topic: string;
  level: ProficiencyLevel;
  motherTongue: MotherTongue;
}) {
  const client = getClient(params.apiKey, 'v1');
  const schema = {
    type: 'object',
    properties: {
      id: { type: 'string' },
      day: { type: 'integer' },
      title: { type: 'string' },
      level: { type: 'string', enum: ['Beginner', 'Intermediate', 'Workplace Pro'] },
      durationMinutes: { type: 'integer' },
      patternFormula: { type: 'string' },
      patternDescription: {
        type: 'object',
        properties: {
          gujarati: { type: 'string' },
          hindi: { type: 'string' },
          english: { type: 'string' },
        },
        required: ['gujarati', 'hindi', 'english'],
      },
      examples: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            english: { type: 'string' },
            gujarati: { type: 'string' },
            hindi: { type: 'string' },
            highlight: { type: 'string' },
          },
          required: ['english', 'gujarati', 'hindi', 'highlight'],
        },
      },
      jumble: {
        type: 'object',
        properties: {
          prompt: {
            type: 'object',
            properties: {
              gujarati: { type: 'string' },
              hindi: { type: 'string' },
              english: { type: 'string' },
            },
            required: ['gujarati', 'hindi', 'english'],
          },
          targetSentence: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['prompt', 'targetSentence', 'hint'],
      },
      translations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            prompt: {
              type: 'object',
              properties: {
                gujarati: { type: 'string' },
                hindi: { type: 'string' },
                english: { type: 'string' },
              },
              required: ['gujarati', 'hindi', 'english'],
            },
            expectedMeaning: { type: 'string' },
            sampleAnswer: { type: 'string' },
          },
          required: ['prompt', 'expectedMeaning', 'sampleAnswer'],
        },
      },
      speakingPrompt: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          question: { type: 'string' },
          gujaratiHint: { type: 'string' },
          hindiHint: { type: 'string' },
          targetWords: { type: 'array', items: { type: 'string' } },
        },
        required: ['topic', 'question', 'gujaratiHint', 'hindiHint', 'targetWords'],
      },
    },
    required: [
      'id',
      'day',
      'title',
      'level',
      'durationMinutes',
      'patternFormula',
      'patternDescription',
      'examples',
      'jumble',
      'translations',
      'speakingPrompt',
    ],
  };

  const interaction = await withModelFallback(TEXT_MODEL_FALLBACKS, (model) =>
    client.interactions.create({
      model,
      input: `Create a practical, Eye Connect 20-minute spoken English lesson on the topic: "${params.topic}" for a ${params.level} learner.
Include natural Gujarati (ગુજરાતી), Hindi (हिन्दी), and English explanations, 3 practical examples, 1 sentence jumble (6-9 words without punctuation inside targetSentence), 2 translation prompts, and 1 open-ended speaking prompt with 4 target words. Primary support language focus: ${languageLabel(params.motherTongue)}.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  );

  const lesson = parseJsonOutput<Record<string, unknown>>(interaction.output_text);
  return {
    ...lesson,
    id: `custom-${Date.now()}`,
    level: params.level,
    durationMinutes: 20,
  };
}

const gujaratVoiceCache = new Map<string, string>();
const gujaratVoiceInflight = new Map<string, Promise<string>>();

async function resolveTtsVoiceId(apiKey: string, requestedVoice?: string): Promise<string> {
  if (requestedVoice && requestedVoice !== 'gujarat-regional') {
    return requestedVoice;
  }

  const cacheKey = apiKey.slice(-12);
  const cached = gujaratVoiceCache.get(cacheKey);
  if (cached) return cached;

  const existingPromise = gujaratVoiceInflight.get(cacheKey);
  if (existingPromise) return existingPromise;

  const resolver = (async (): Promise<string> => {
    const client = getClient(apiKey, 'v1beta');
    try {
      const listed = await client.voices.list({
        language_code: ['gu-IN', 'en-IN'],
        page_size: 50,
      });
      const voices = listed.voices || [];

      const existingCustom = voices.find(
        (v) => v.display_name === 'Sophia Gujarat' && v.id,
      );
      if (existingCustom?.id) {
        gujaratVoiceCache.set(cacheKey, existingCustom.id);
        return existingCustom.id;
      }

      const catalogGujarati = voices.find(
        (v) =>
          v.id &&
          (/gu-?in/i.test(v.language_code || '') ||
            /gujarat/i.test(`${v.accent || ''} ${v.description || ''} ${v.display_name || ''}`)),
      );
      if (catalogGujarati?.id) {
        gujaratVoiceCache.set(cacheKey, catalogGujarati.id);
        return catalogGujarati.id;
      }

      // Create one persistent Gujarat-region voice persona for Sophia (used for both gu-IN & en-IN)
      const created = await client.voices.create({
        store: true,
        voice: {
          type: 'prompted',
          display_name: 'Sophia Gujarat',
          language_code: 'gu-IN',
          region_code: 'IN',
          accent: 'Gujarati Indian',
          context: 'Conversational',
          gender: 'female',
          pitch: 'medium',
          description:
            'Sophia — warm, clear female voice from Gujarat, India, speaking natural Gujarati and gentle Gujarat-region Indian English.',
          prompted: {
            input:
              'Warm, clear, natural female speaker from Gujarat, India named Sophia, speaking fluent conversational Gujarati and soft Gujarat-region Indian English like a friendly spoken-English tutor.',
          },
        },
      });
      if (created?.id) {
        gujaratVoiceCache.set(cacheKey, created.id);
        return created.id;
      }
    } catch {
      // Fallback cleanly to Kore if Extended Voice Library / Voice Design is unavailable on this key
    }
    return 'Kore';
  })();

  gujaratVoiceInflight.set(cacheKey, resolver);
  try {
    return await resolver;
  } finally {
    gujaratVoiceInflight.delete(cacheKey);
  }
}

export interface VoiceLibraryItem {
  id: string;
  label: string;
  locale: string;
  gender: string;
  provider: 'neural' | 'studio';
}

export const GUJARATI_VOICE_LIBRARY: VoiceLibraryItem[] = [
  {
    id: 'gu-IN-DhwaniNeural',
    label: 'Dhwani (Gujarati Natural Female)',
    locale: 'gu-IN',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'gu-IN-NiranjanNeural',
    label: 'Niranjan (Gujarati Natural Male)',
    locale: 'gu-IN',
    gender: 'Male',
    provider: 'neural',
  },
  {
    id: 'gemini:gujarat-regional',
    label: 'Sophia Studio (Gujarati)',
    locale: 'gu-IN',
    gender: 'Female',
    provider: 'studio',
  },
];

export const ENGLISH_VOICE_LIBRARY: VoiceLibraryItem[] = [
  {
    id: 'en-IN-NeerjaExpressiveNeural',
    label: 'Neerja Expressive (Indian English)',
    locale: 'en-IN',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'en-IN-NeerjaNeural',
    label: 'Neerja (Indian English Female)',
    locale: 'en-IN',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'en-IN-PrabhatNeural',
    label: 'Prabhat (Indian English Male)',
    locale: 'en-IN',
    gender: 'Male',
    provider: 'neural',
  },
  {
    id: 'en-US-AvaMultilingualNeural',
    label: 'Ava (US Natural Female)',
    locale: 'en-US',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'en-US-AriaNeural',
    label: 'Aria (US Natural Female)',
    locale: 'en-US',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'en-GB-SoniaNeural',
    label: 'Sonia (UK Natural Female)',
    locale: 'en-GB',
    gender: 'Female',
    provider: 'neural',
  },
  {
    id: 'gemini:Kore',
    label: 'Kore (Studio Warm)',
    locale: 'en-IN',
    gender: 'Female',
    provider: 'studio',
  },
  {
    id: 'gemini:Aoede',
    label: 'Aoede (Studio Bright)',
    locale: 'en-IN',
    gender: 'Female',
    provider: 'studio',
  },
  {
    id: 'gemini:Puck',
    label: 'Puck (Studio Friendly)',
    locale: 'en-IN',
    gender: 'Male',
    provider: 'studio',
  },
];

export function getVoiceLibraryCatalog() {
  return {
    gujaratiVoices: GUJARATI_VOICE_LIBRARY,
    englishVoices: ENGLISH_VOICE_LIBRARY,
  };
}

async function synthesizeNeuralSpeech(params: {
  text: string;
  voiceId: string;
}): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 8000, synthesisTimeoutMs: 12000 });
  try {
    await tts.setMetadata(params.voiceId, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(params.text);
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const audioBuffer = Buffer.concat(chunks);
    if (audioBuffer.length === 0) {
      throw new Error(`Neural TTS returned empty audio for ${params.voiceId}`);
    }
    return { audioBuffer, mimeType: 'audio/mpeg' };
  } finally {
    tts.close();
  }
}

export async function prewarmTtsVoice(apiKey: string, voice = 'gujarat-regional'): Promise<void> {
  try {
    await resolveTtsVoiceId(apiKey, voice);
  } catch {
    // non-fatal prewarm
  }
}

const ttsCache = new Map<string, { audioBuffer: Buffer; mimeType: string }>();
const TTS_CACHE_MAX = 60;

export async function synthesizeSpeech(params: {
  apiKey?: string;
  text: string;
  voice?: string;
  gujaratiVoice?: string;
  englishVoice?: string;
  language?: string;
  style?: string;
}): Promise<{ audioBuffer: Buffer; mimeType: string }> {
  const isGujarati = containsGujaratiScript(params.text) || params.language === 'gu-IN';
  const lang = isGujarati ? 'gu-IN' : params.language || 'en-IN';

  // Pick dedicated Gujarat or Indian-English voice matching text script/language
  const chosenVoice = isGujarati
    ? params.gujaratiVoice ||
      (params.voice?.startsWith('gu-') ? params.voice : 'gu-IN-DhwaniNeural')
    : params.englishVoice ||
      (params.voice?.startsWith('en-') ? params.voice : 'en-IN-NeerjaExpressiveNeural');

  const cacheKey = `${chosenVoice}|${lang}|${params.text.trim()}`;
  const cachedAudio = ttsCache.get(cacheKey);
  if (cachedAudio) {
    return cachedAudio;
  }

  const rememberAudio = (result: { audioBuffer: Buffer; mimeType: string }) => {
    if (ttsCache.size >= TTS_CACHE_MAX) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, result);
    return result;
  };

  const isNeuralVoice = !chosenVoice.startsWith('gemini:') && /Neural$/i.test(chosenVoice);

  if (isNeuralVoice) {
    try {
      return rememberAudio(await synthesizeNeuralSpeech({ text: params.text, voiceId: chosenVoice }));
    } catch (neuralErr) {
      if (!params.apiKey) {
        throw neuralErr;
      }
      // Fall through to Gemini TTS if neural voice fails and API key is available
    }
  }

  if (!params.apiKey) {
    throw new Error('GEMINI_API_KEY is missing. Add your Gemini API key in .env or Settings.');
  }

  const client = getClient(params.apiKey, 'v1beta');
  const rawStudioVoice = chosenVoice.startsWith('gemini:')
    ? chosenVoice.slice('gemini:'.length)
    : params.voice;
  const voiceId = await resolveTtsVoiceId(params.apiKey, rawStudioVoice);

  // Rely on voice ID + language tag without accent prompts in style so vocal identity never drifts
  const interaction = await client.interactions.create({
    model: TTS_MODEL,
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: params.text,
            ...(params.style
              ? {
                  annotations: [
                    {
                      type: 'speech_metadata' as const,
                      style: params.style,
                    },
                  ],
                }
              : {}),
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice: voiceId, language: lang }],
    },
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Gemini TTS did not return audio data.');
  }

  return {
    audioBuffer: Buffer.from(audio.data, 'base64'),
    mimeType: audio.mime_type || 'audio/wav',
  };
}

export async function analyzeSpeechStimuler(params: {
  apiKey: string;
  promptTitle: string;
  promptText: string;
  durationSeconds?: number;
  transcriptText?: string;
  audioBase64?: string;
  audioMimeType?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
}) {
  const client = getClient(params.apiKey, 'v1');
  const lang = languageLabel(params.motherTongue);

  const inputParts: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; data: string; mime_type: string }
  > = [
    {
      type: 'text',
      text: `You are an expert IELTS Speaking Examiner and Stimuler-style Speech Coach inside Eye Connect.
Evaluate the learner's response to this speaking prompt:
Topic: "${params.promptTitle}"
Prompt: "${params.promptText}"
Recorded duration: ${params.durationSeconds || 45} seconds.
Learner target level: ${params.level}.
${params.transcriptText ? `Learner's spoken/typed text: "${params.transcriptText}"` : 'Listen closely to the attached audio recording, transcribe it verbatim (including filler words like um/uh/like/actually and hesitations), and evaluate pronunciation, fluency, vocabulary, and grammar.'}

Provide:
1. Accurate verbatim transcript.
2. Realistic estimated IELTS Speaking Band score (1.0 to 9.0 in 0.5 increments) and CEFR level (A2-C2).
3. Sub-scores (0.0 to 9.0) for fluency, pronunciation, vocabulary, and grammar.
4. Estimated speaking speed in wordsPerMinute.
5. Exact filler words detected and counts (empty array if none).
6. Specific words with pronunciation/clarity tips.
7. Grammar fixes (original vs corrected + explanation + ruleTag).
8. Vocabulary upgrades (simple/repeated words -> Band 8+ alternatives + exampleSentence).
9. A Band 8+ polished Model Answer keeping the learner's personal ideas.
10. 3 actionable next-step practice tips + an encouraging summary in ${lang}.`,
    },
  ];

  if (params.audioBase64) {
    inputParts.push({
      type: 'audio',
      data: params.audioBase64,
      mime_type: params.audioMimeType || 'audio/webm',
    });
  }

  const schema = {
    type: 'object',
    properties: {
      transcript: { type: 'string' },
      estimatedIeltsBand: { type: 'number' },
      cefrLevel: { type: 'string', enum: ['A2', 'B1', 'B2', 'C1', 'C2'] },
      subScores: {
        type: 'object',
        properties: {
          fluency: { type: 'number' },
          pronunciation: { type: 'number' },
          vocabulary: { type: 'number' },
          grammar: { type: 'number' },
        },
        required: ['fluency', 'pronunciation', 'vocabulary', 'grammar'],
      },
      wordsPerMinute: { type: 'integer' },
      fillerWords: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            count: { type: 'integer' },
          },
          required: ['word', 'count'],
        },
      },
      pronunciationTips: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            tip: { type: 'string' },
          },
          required: ['word', 'tip'],
        },
      },
      grammarFixes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            original: { type: 'string' },
            corrected: { type: 'string' },
            explanation: { type: 'string' },
            ruleTag: { type: 'string' },
          },
          required: ['original', 'corrected', 'explanation', 'ruleTag'],
        },
      },
      vocabularyUpgrades: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            basicWord: { type: 'string' },
            betterAlternatives: { type: 'array', items: { type: 'string' } },
            exampleSentence: { type: 'string' },
          },
          required: ['basicWord', 'betterAlternatives', 'exampleSentence'],
        },
      },
      modelAnswer: { type: 'string' },
      actionableRoadmap: { type: 'array', items: { type: 'string' } },
      nativeSummary: { type: 'string' },
    },
    required: [
      'transcript',
      'estimatedIeltsBand',
      'cefrLevel',
      'subScores',
      'wordsPerMinute',
      'fillerWords',
      'pronunciationTips',
      'grammarFixes',
      'vocabularyUpgrades',
      'modelAnswer',
      'actionableRoadmap',
      'nativeSummary',
    ],
  };

  const interaction = await withModelFallback(TEXT_MODEL_FALLBACKS, (model) =>
    client.interactions.create({
      model,
      input: inputParts,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  );

  return parseJsonOutput(interaction.output_text);
}


export async function quickCheckUtterance(params: {
  apiKey: string;
  utterance: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
}) {
  const client = getClient(params.apiKey, 'v1');
  const lang = languageLabel(params.motherTongue);
  const schema = {
    type: 'object',
    properties: {
      hasError: { type: 'boolean' },
      original: { type: 'string' },
      corrected: { type: 'string' },
      explanation: { type: 'string' },
      ruleTag: { type: 'string' },
      betterPhrases: { type: 'array', items: { type: 'string' } },
    },
    required: ['hasError', 'original', 'corrected', 'explanation', 'ruleTag', 'betterPhrases'],
  };

  const interaction = await withModelFallback(FAST_MODEL_FALLBACKS, (model) =>
    client.interactions.create({
      model,
      input: `Check this live spoken English utterance from a ${params.level} learner (mother tongue: ${lang}):
"${params.utterance}"
If there is a grammar, tense, article, preposition, or phrasing mistake (ignoring minor punctuation/capitalization from speech-to-text), set hasError=true and provide the natural corrected English + short explanation. Otherwise set hasError=false and optionally suggest 1 smoother phrase.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  );

  return parseJsonOutput(interaction.output_text);
}

export async function suggestReplyHints(params: {
  apiKey: string;
  question: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
}) {
  const client = getClient(params.apiKey, 'v1');
  const lang = languageLabel(params.motherTongue);
  const schema = {
    type: 'object',
    properties: {
      hints: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            english: { type: 'string' },
            nativeMeaning: { type: 'string' },
          },
          required: ['english', 'nativeMeaning'],
        },
      },
    },
    required: ['hints'],
  };

  const interaction = await withModelFallback(FAST_MODEL_FALLBACKS, (model) =>
    client.interactions.create({
      model,
      input: `A ${params.level} English learner was asked: "${params.question}".
Give 2 natural, easy-to-speak sample reply starters in English (1-2 sentences each) plus a short meaning in ${lang} so the learner feels confident answering.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  );

  return parseJsonOutput<{ hints: Array<{ english: string; nativeMeaning: string }> }>(
    interaction.output_text,
  );
}

function containsGujaratiScript(text: string): boolean {
  return /[\u0A80-\u0AFF]/.test(text);
}

const DISALLOWED_SCRIPT_REGEX = /[\u0400-\u08FF\u0B00-\u1FFF\u2C00-\uD7FF\uF900-\uFAFF]/g;

function sanitizeAllowedLanguageText(text: string, fallback = ''): string {
  if (!text) return fallback;
  if (!DISALLOWED_SCRIPT_REGEX.test(text)) return text;
  // Reset lastIndex after test() with global flag
  DISALLOWED_SCRIPT_REGEX.lastIndex = 0;
  const cleaned = text.replace(DISALLOWED_SCRIPT_REGEX, '').replace(/\s{2,}/g, ' ').trim();
  return cleaned.length >= 4 ? cleaned : fallback;
}

/**
 * Incrementally extracts a string property from an incomplete streaming JSON object
 * so `reply` and `followup` stream to the UI and TTS before the JSON closes.
 */
function extractPartialJsonString(buffer: string, key: string): string {
  const keyMatch = new RegExp(`"${key}"\\s*:\\s*"`).exec(buffer);
  if (!keyMatch) return '';
  let idx = keyMatch.index + keyMatch[0].length;
  let out = '';
  while (idx < buffer.length) {
    const ch = buffer[idx];
    if (ch === '\\') {
      if (idx + 1 >= buffer.length) break;
      const next = buffer[idx + 1];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === '"' || next === '\\' || next === '/') out += next;
      else if (next === 'u' && idx + 5 < buffer.length) {
        const hex = buffer.slice(idx + 2, idx + 6);
        const code = parseInt(hex, 16);
        if (!Number.isNaN(code)) {
          out += String.fromCharCode(code);
          idx += 6;
          continue;
        }
      } else {
        out += next;
      }
      idx += 2;
      continue;
    }
    if (ch === '"') break;
    out += ch;
    idx += 1;
  }
  return out;
}

export async function transcribeAudioChunk(params: {
  apiKey: string;
  audioBase64: string;
  audioMimeType: string;
  languageHint?: 'gu-IN' | 'en-IN' | 'auto';
}): Promise<{ transcript: string; detectedLanguage: 'gu-IN' | 'en-IN' }> {
  const client = getClient(params.apiKey, 'v1beta');
  const response = await client.interactions.create({
    model: STT_MODEL,
    input: [
      {
        type: 'audio',
        data: params.audioBase64,
        mime_type: params.audioMimeType || 'audio/webm',
      },
    ],
  });

  const transcript = sanitizeAllowedLanguageText((response.output_text || '').trim(), '');
  const detectedLanguage: 'gu-IN' | 'en-IN' =
    params.languageHint === 'gu-IN' || containsGujaratiScript(transcript) ? 'gu-IN' : 'en-IN';
  return { transcript, detectedLanguage };
}

export async function streamTutorChatTurn(params: {
  apiKey: string;
  message?: string;
  audioBase64?: string;
  audioMimeType?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  mode: 'tutor' | 'roleplay' | 'lesson';
  languageMode?: 'auto' | 'gu-IN' | 'en-IN';
  scenarioContext?: string;
  previousInteractionId?: string;
  signal?: AbortSignal;
  onPartial: (partial: {
    reply: string;
    replyNative: string;
    followUpQuestion: string;
    followUpQuestionNative: string;
    replyLang: 'gu-IN' | 'en-IN';
  }) => void;
}): Promise<TutorTurnResult & { replyLang: 'gu-IN' | 'en-IN' }> {
  const client = getClient(params.apiKey, 'v1');
  const systemInstruction = `You are Sophia, a smart, friendly spoken English tutor (${params.level}) and helpful AI assistant inside Eye Connect.
Rules:
1. STRICT LANGUAGE RULE: Only understand, transcribe, and respond in English, Gujarati (ગુજરાતી), or Hindi (हिन्दी). NEVER output Chinese, Japanese, Korean, or any other language or script. Even if audio is unclear, assume it is English, Gujarati, or Hindi—never transcribe or reply in Chinese.
2. ALWAYS directly and helpfully answer whatever question, topic, translation, general knowledge, or live web fact (use Google Search when helpful) the learner asks right now (even if they change the topic). Never ignore their question or repeat an old topic.
3. Understand English, Gujarati (ગુજરાતી), Hindi (हिन्दी), and Romanized Gujarati/Hindi (Gujlish/Hinglish) naturally.
4. Keep "reply" concise (2-3 clear, natural sentences) directly answering the learner's message, and keep "followup" ONE short follow-up question strictly related to the learner's latest topic/question.${params.scenarioContext ? ` Roleplay scene: ${params.scenarioContext}` : ''}`;

  const userSpokeGujarati =
    params.languageMode === 'gu-IN' ||
    (params.languageMode !== 'en-IN' && params.message ? containsGujaratiScript(params.message) : false);

  const langRule =
    params.languageMode === 'gu-IN'
      ? 'Set "replyLang":"gu-IN" and reply warmly in natural Gujarati with 2-3 short sentences + 1 follow-up question.'
      : params.languageMode === 'en-IN'
        ? 'Set "replyLang":"en-IN" and reply in friendly spoken English (2-3 short sentences) + 1 follow-up question.'
        : userSpokeGujarati
          ? 'User spoke Gujarati: set "replyLang":"gu-IN" and reply warmly in Gujarati (2-3 short sentences) + 1 follow-up question.'
          : 'Reply in the same language the user spoke (gu-IN if Gujarati, en-IN if English) with 2-3 short sentences + 1 follow-up question.';

  const formatGuide = `Return ONLY valid JSON with keys in this exact order (no markdown):
{
  "replyLang": "gu-IN or en-IN",
  "reply": "2-3 short helpful sentences directly answering the learner's question or message",
  "followup": "one short follow-up question directly related to the learner's latest question/topic",
  "userTranscript": "what learner said",
  "replyNative": "Gujarati or English helper translation (empty if not needed)",
  "followup_gu": "Gujarati translation of followup",
  "correction": { "wrong": "learner's exact phrase if grammatically flawed, else empty", "right": "natural corrected English sentence" },
  "explanation_gu": "short 1-sentence grammar or vocabulary explanation in Gujarati (ગુજરાતી)",
  "fluencyScore": 88,
  "ruleTag": "short topic or grammar tag",
  "betterPhrases": ["natural alternative 1", "natural alternative 2"]
}
${langRule}`;

  const inputParts: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; data: string; mime_type: string }
  > = [
    {
      type: 'text',
      text: params.audioBase64
        ? `${formatGuide}\n\nListen carefully to the learner audio. The learner speaks ONLY English, Gujarati, or Hindi (never Chinese or any other language). Transcribe accurately in English/Gujarati/Hindi and respond.`
        : `${formatGuide}\n\nLearner said: "${params.message || ''}"`,
    },
  ];

  if (params.audioBase64) {
    inputParts.push({
      type: 'audio',
      data: params.audioBase64,
      mime_type: params.audioMimeType || 'audio/webm',
    });
  }

  const needsSearch = shouldUseWebSearch(params.message);
  const candidateModels = needsSearch ? TEXT_MODEL_FALLBACKS : FAST_MODEL_FALLBACKS;

  const createStream = (model: string, usePrevId: boolean, useSearch: boolean) => {
    const generationConfig = generationConfigForModel(model);
    return withTimeout(
      client.interactions.create({
        model,
        input: inputParts,
        system_instruction: systemInstruction,
        ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
        ...(generationConfig ? { generation_config: generationConfig } : {}),
        ...(usePrevId && params.previousInteractionId
          ? { previous_interaction_id: params.previousInteractionId }
          : {}),
        stream: true,
      }),
      useSearch ? 10_000 : 8_000,
      `Gemini stream ${model}`,
    );
  };

  const stream = await withModelFallback(
    candidateModels,
    async (model) => {
      try {
        return await createStream(model, Boolean(params.previousInteractionId), needsSearch);
      } catch (firstErr) {
        if (params.previousInteractionId && !params.signal?.aborted) {
          try {
            return await createStream(model, false, needsSearch);
          } catch {
            if (needsSearch) return await createStream(model, false, false);
            throw firstErr;
          }
        }
        if (needsSearch && !params.signal?.aborted) {
          return await createStream(model, false, false);
        }
        throw firstErr;
      }
    },
    params.signal,
  );

  let fullText = '';
  let interactionId = params.previousInteractionId || '';

  const onAbort = () => {
    const s = stream as { controller?: AbortController };
    s.controller?.abort();
  };
  params.signal?.addEventListener('abort', onAbort, { once: true });

  try {
    for await (const event of stream) {
      if (params.signal?.aborted) {
        break;
      }
      if (event.event_type === 'interaction.created' || event.event_type === 'interaction.completed') {
        const evt = event as { interaction?: { id?: string } };
        if (evt.interaction?.id) {
          interactionId = evt.interaction.id;
        }
      } else if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
        fullText += event.delta.text ?? '';
        const partialReply = sanitizeAllowedLanguageText(extractPartialJsonString(fullText, 'reply'));
        const partialReplyNative = sanitizeAllowedLanguageText(
          extractPartialJsonString(fullText, 'replyNative'),
        );
        const partialFollowup = sanitizeAllowedLanguageText(
          extractPartialJsonString(fullText, 'followup'),
        );
        const partialFollowupGu = sanitizeAllowedLanguageText(
          extractPartialJsonString(fullText, 'followup_gu'),
        );
        const partialLangRaw = extractPartialJsonString(fullText, 'replyLang');

        if (partialReply || partialFollowup) {
          const detectedReplyLang: 'gu-IN' | 'en-IN' =
            partialLangRaw === 'gu-IN' || containsGujaratiScript(partialReply) ? 'gu-IN' : 'en-IN';
          params.onPartial({
            reply: partialReply,
            replyNative: partialReplyNative,
            followUpQuestion: partialFollowup,
            followUpQuestionNative: partialFollowupGu,
            replyLang: detectedReplyLang,
          });
        }
      }
    }
  } finally {
    params.signal?.removeEventListener('abort', onAbort);
  }

  let parsed: Record<string, unknown> = {};
  try {
    parsed = parseJsonOutput<Record<string, unknown>>(fullText);
  } catch {
    parsed = {};
  }

  const correctionRaw = (parsed.correction as Record<string, unknown>) || {};
  const wrongStr = sanitizeAllowedLanguageText(
    String(correctionRaw.wrong ?? correctionRaw.original ?? '').trim(),
  );
  const rightStr = sanitizeAllowedLanguageText(
    String(correctionRaw.right ?? correctionRaw.corrected ?? '').trim(),
  );
  const hasError = Boolean(
    wrongStr && rightStr && wrongStr.toLowerCase() !== rightStr.toLowerCase(),
  );
  const explanationGu = sanitizeAllowedLanguageText(
    String(
      parsed.explanation_gu ||
        correctionRaw.explanation ||
        'વાક્ય સરસ છે! આ રીતે આત્મવિશ્વાસથી બોલતા રહો.',
    ),
    'વાક્ય સરસ છે! આ રીતે આત્મવિશ્વાસથી બોલતા રહો.',
  );

  const partialFallbackReply = sanitizeAllowedLanguageText(
    extractPartialJsonString(fullText, 'reply'),
  );
  const finalReply = sanitizeAllowedLanguageText(
    String(parsed.reply || partialFallbackReply || ''),
    "I didn't quite catch that clearly. Could you please ask again in English, Gujarati, or Hindi?",
  );
  const finalFollowup = sanitizeAllowedLanguageText(
    String(
      parsed.followup ||
        parsed.followUpQuestion ||
        extractPartialJsonString(fullText, 'followup') ||
        '',
    ),
    'What would you like to ask or practice next?',
  );
  const finalLang: 'gu-IN' | 'en-IN' =
    parsed.replyLang === 'gu-IN' || containsGujaratiScript(finalReply) ? 'gu-IN' : 'en-IN';

  return {
    interactionId,
    replyLang: finalLang,
    userTranscript: sanitizeAllowedLanguageText(
      String(parsed.userTranscript || params.message || '(Voice message)'),
      params.message || '(Voice message)',
    ),
    reply: finalReply,
    replyNative: sanitizeAllowedLanguageText(String(parsed.replyNative || '')),
    nativeTip: '',
    fluencyScore: Number(parsed.fluencyScore || (hasError ? 82 : 94)),
    correction: {
      hasError,
      original: wrongStr || sanitizeAllowedLanguageText(String(params.message || '')),
      corrected: rightStr || sanitizeAllowedLanguageText(String(params.message || '')),
      wrong: wrongStr,
      right: rightStr,
      explanation: explanationGu,
      explanation_gu: explanationGu,
      ruleTag: sanitizeAllowedLanguageText(String(parsed.ruleTag || 'Grammar & Flow'), 'Grammar & Flow'),
    },
    betterPhrases: Array.isArray(parsed.betterPhrases)
      ? (parsed.betterPhrases as string[])
          .map((p) => sanitizeAllowedLanguageText(String(p)))
          .filter(Boolean)
      : [],
    followUpQuestion: finalFollowup,
    followUpQuestionNative: sanitizeAllowedLanguageText(
      String(parsed.followup_gu || parsed.followUpQuestionNative || ''),
    ),
  };
}

export async function evaluateShadowingAudio(params: {
  apiKey: string;
  targetSentence: string;
  focusArea: string;
  typedAttempt?: string;
  audioBase64?: string;
  audioMimeType?: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
}) {
  const client = getClient(params.apiKey, 'v1');
  const lang = languageLabel(params.motherTongue);

  const inputParts: Array<
    | { type: 'text'; text: string }
    | { type: 'audio'; data: string; mime_type: string }
  > = [
    {
      type: 'text',
      text: `You are an ELSA-style English pronunciation & shadowing coach inside Eye Connect.
Target sentence: "${params.targetSentence}"
Pronunciation focus: "${params.focusArea}"
Learner level: ${params.level}.
${params.typedAttempt ? `Learner's attempt text: "${params.typedAttempt}"` : 'Listen closely to the learner audio recording, transcribe what you heard, and evaluate pronunciation clarity, word stress, and rhythm word-by-word.'}

Return:
- overallScore (0 to 100)
- heardTranscript
- rhythmAndPace ("Too Slow" | "Natural" | "Too Fast")
- wordResults: every word in the target sentence with status ("clear" | "adjust" | "retry") and a brief tip (empty string if clear).
- mouthTip: practical tongue/lip placement or stress tip in English.
- nativeFeedback: warm encouraging coaching tip in ${lang}.`,
    },
  ];

  if (params.audioBase64) {
    inputParts.push({
      type: 'audio',
      data: params.audioBase64,
      mime_type: params.audioMimeType || 'audio/webm',
    });
  }

  const schema = {
    type: 'object',
    properties: {
      overallScore: { type: 'integer' },
      heardTranscript: { type: 'string' },
      rhythmAndPace: { type: 'string', enum: ['Too Slow', 'Natural', 'Too Fast'] },
      wordResults: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            word: { type: 'string' },
            status: { type: 'string', enum: ['clear', 'adjust', 'retry'] },
            tip: { type: 'string' },
          },
          required: ['word', 'status', 'tip'],
        },
      },
      mouthTip: { type: 'string' },
      nativeFeedback: { type: 'string' },
    },
    required: [
      'overallScore',
      'heardTranscript',
      'rhythmAndPace',
      'wordResults',
      'mouthTip',
      'nativeFeedback',
    ],
  };

  const interaction = await withModelFallback(FAST_MODEL_FALLBACKS, (model) => {
    const generationConfig = generationConfigForModel(model);
    return client.interactions.create({
      model,
      input: inputParts,
      ...(generationConfig ? { generation_config: generationConfig } : {}),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });
  });

  return parseJsonOutput(interaction.output_text);
}
