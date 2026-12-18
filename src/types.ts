export type MotherTongue = 'gujarati' | 'hindi' | 'english';
export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Workplace Pro';

export interface LessonData {
  id: string;
  day: number;
  title: string;
  level: ProficiencyLevel;
  durationMinutes: number;
  patternFormula: string;
  patternDescription: Record<MotherTongue, string>;
  examples: Array<{
    english: string;
    gujarati: string;
    hindi: string;
    highlight: string;
  }>;
  jumble: {
    prompt: Record<MotherTongue, string>;
    targetSentence: string;
    hint: string;
  };
  translations: Array<{
    prompt: Record<MotherTongue, string>;
    expectedMeaning: string;
    sampleAnswer: string;
  }>;
  speakingPrompt: {
    topic: string;
    question: string;
    gujaratiHint: string;
    hindiHint: string;
    targetWords: string[];
  };
}

export interface RoleplayScenario {
  id: string;
  title: string;
  badge: string;
  level: ProficiencyLevel;
  tutorRole: string;
  userRole: string;
  goal: string;
  openingLine: string;
  gujaratiTip: string;
  hindiTip: string;
  keyPhrases: string[];
}

export interface TutorTurnResult {
  interactionId: string;
  replyLang?: 'gu-IN' | 'en-IN';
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

export interface SavedMistake {
  id: string;
  original: string;
  corrected: string;
  explanation: string;
  ruleTag: string;
  betterPhrases: string[];
  savedAt: string;
}

export interface UserProgress {
  xp: number;
  streakDays: number;
  lastActiveDate?: string;
  minutesToday: number;
  completedLessonIds: string[];
  recentScores: number[];
  mistakes: SavedMistake[];
}

export interface DailyPhrase {
  phrase: string;
  meaning: Record<MotherTongue, string>;
  example: string;
}

export interface PronunciationDrill {
  id: string;
  focusArea: string;
  title: string;
  targetSentence: string;
  phoneticGuide: string;
  gujaratiTip: string;
  hindiTip: string;
  englishTip: string;
}

export interface CommonFixDrill {
  id: string;
  avoidPhrase: string;
  naturalPhrase: string;
  category: string;
  explanation: Record<MotherTongue, string>;
  example: string;
}

export interface ShadowingEvaluation {
  overallScore: number;
  heardTranscript: string;
  rhythmAndPace: 'Too Slow' | 'Natural' | 'Too Fast';
  wordResults: Array<{
    word: string;
    status: 'clear' | 'adjust' | 'retry';
    tip: string;
  }>;
  mouthTip: string;
  nativeFeedback: string;
}

export interface StimulerPrompt {
  id: string;
  category: '60s Impromptu' | 'IELTS Part 1' | 'IELTS Part 2 Cue Card' | 'IELTS Part 3' | 'Career & Tech';
  title: string;
  prompt: string;
  cuePoints: string[];
  targetSeconds: number;
  gujaratiHint: string;
  hindiHint: string;
}

export interface StimulerAnalysisResult {
  transcript: string;
  estimatedIeltsBand: number;
  cefrLevel: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  subScores: {
    fluency: number;
    pronunciation: number;
    vocabulary: number;
    grammar: number;
  };
  wordsPerMinute: number;
  fillerWords: Array<{ word: string; count: number }>;
  pronunciationTips: Array<{ word: string; tip: string }>;
  grammarFixes: Array<{
    original: string;
    corrected: string;
    explanation: string;
    ruleTag: string;
  }>;
  vocabularyUpgrades: Array<{
    basicWord: string;
    betterAlternatives: string[];
    exampleSentence: string;
  }>;
  modelAnswer: string;
  actionableRoadmap: string[];
  nativeSummary: string;
}

