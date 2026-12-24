import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  MessageSquare,
  Mic,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel } from '../types';
import { playSpeechAudio } from '../lib/audio';

export interface DailyTopicItem {
  id: string;
  title: string;
  category: 'Daily Life' | 'Career & Office' | 'Travel' | 'Social';
  level: ProficiencyLevel;
  description: Record<MotherTongue, string>;
  openingLine: string;
  keyPhrases: Array<{ english: string; gujarati: string }>;
}

const DAILY_TOPIC_BANK: DailyTopicItem[] = [
  {
    id: 'topic-morning-tea',
    title: 'Morning Routine & Tea Time',
    category: 'Daily Life',
    level: 'Beginner',
    description: {
      gujarati: 'સવારે ઉઠવાથી લઈને ચા-નાસ્તા સુધીની રોજિંદી વાતો સરળ અંગ્રેજીમાં કરો.',
      hindi: 'सुबह उठने से लेकर चाय-नाश्ते तक की रोज़मर्रा की बातें आसान अंग्रेज़ी में करें।',
      english: 'Talk naturally about waking up, breakfast, and starting your morning.',
    },
    openingLine:
      'Good morning! Let us practice talking about your morning. What time do you usually wake up, and do you drink tea or coffee?',
    keyPhrases: [
      { english: 'I usually wake up at seven o’clock.', gujarati: 'હું સામાન્ય રીતે સાત વાગ્યે ઉઠું છું.' },
      { english: 'I love drinking hot tea in the morning.', gujarati: 'મને સવારે ગરમ ચા પીવી ગમે છે.' },
      { english: 'Then I get ready for my work.', gujarati: 'પછી હું મારા કામ માટે તૈયાર થાઉં છું.' },
    ],
  },
  {
    id: 'topic-doctor-clinic',
    title: 'Visiting a Doctor Clinic',
    category: 'Daily Life',
    level: 'Beginner',
    description: {
      gujarati: 'તબીયત ખરાબ હોય ત્યારે ડોક્ટર સાથે લક્ષણો અને દવા વિશે કેવી રીતે વાત કરવી.',
      hindi: 'तबीयत खराब होने पर डॉक्टर से लक्षण और दवाई के बारे में बात करना सीखें।',
      english: 'Explain basic symptoms like fever or headache politely to a doctor.',
    },
    openingLine:
      'Hello! Imagine I am your doctor today. What seems to be the problem, and since when are you feeling unwell?',
    keyPhrases: [
      { english: 'I have had a fever since yesterday.', gujarati: 'મને ગઈકાલથી તાવ છે.' },
      { english: 'How many times should I take this medicine?', gujarati: 'આ દવા મારે દિવસમાં કેટલી વાર લેવી?' },
      { english: 'Should I take it after meals?', gujarati: 'શું આ જમ્યા પછી લેવાની છે?' },
    ],
  },
  {
    id: 'topic-market-shopping',
    title: 'Vegetable Market & Shopping',
    category: 'Daily Life',
    level: 'Beginner',
    description: {
      gujarati: 'દુકાન કે માર્કેટમાં ભાવ પૂછવો, વસ્તુ માંગવી અને પેમેન્ટ કરવું.',
      hindi: 'बाज़ार में दाम पूछना, सामान मांगना और पेमेंट करने की प्रैक्टिस करें।',
      english: 'Ask prices, compare items, and pay smoothly at a shop or market.',
    },
    openingLine:
      'Welcome to the market! What fresh vegetables or groceries would you like to buy today?',
    keyPhrases: [
      { english: 'How much is one kilo of tomatoes?', gujarati: 'એક કિલો ટમેટાનો ભાવ શું છે?' },
      { english: 'Can you give me a small discount?', gujarati: 'શું તમે થોડું ડિસ્કાઉન્ટ આપી શકો?' },
      { english: 'Can I pay using UPI or online?', gujarati: 'શું હું UPI થી ઓનલાઈન પેમેન્ટ કરી શકું?' },
    ],
  },
  {
    id: 'topic-self-intro',
    title: 'Confident Self-Introduction',
    category: 'Career & Office',
    level: 'Beginner',
    description: {
      gujarati: 'કોઈ પણ નવી જગ્યાએ કે ઇન્ટરવ્યુમાં તમારો પરિચય સરસ રીતે આપો.',
      hindi: 'किसी भी नई जगह या इंटरव्यू में अपना परिचय आत्मविश्वास से दें।',
      english: 'Introduce your name, background, strengths, and goals smoothly.',
    },
    openingLine:
      'Nice to meet you! Imagine we just met at an interview or event. Could you introduce yourself in 3 or 4 simple sentences?',
    keyPhrases: [
      { english: 'Hi, my name is... and I am from...', gujarati: 'નમસ્તે, મારું નામ... છે અને હું... થી છું.' },
      { english: 'Currently, I work as a...', gujarati: 'હાલમાં હું... તરીકે કામ કરું છું.' },
      { english: 'I enjoy learning new skills every day.', gujarati: 'મને રોજ નવી સ્કિલ શીખવી ગમે છે.' },
    ],
  },
  {
    id: 'topic-job-interview',
    title: 'Job Interview Q&A',
    category: 'Career & Office',
    level: 'Intermediate',
    description: {
      gujarati: 'ઇન્ટરવ્યુમાં પૂછાતા કોમન પ્રશ્નો (Strengths, Experience, Why hire you) ની તૈયારી.',
      hindi: 'इंटरव्यू के आम सवालों के आत्मविश्वास भरे जवाब देने का अभ्यास करें।',
      english: 'Practice answering strengths, experience, and career goal questions.',
    },
    openingLine:
      'Welcome to your mock interview! Let us start with a classic question: What is your biggest strength, and why should we hire you?',
    keyPhrases: [
      { english: 'My biggest strength is solving problems calmly.', gujarati: 'મારી સૌથી મોટી તાકાત શાંતિથી સમસ્યા ઉકેલવાની છે.' },
      { english: 'I am a fast learner and team player.', gujarati: 'હું ઝડપથી શીખું છું અને ટીમ સાથે કામ કરું છું.' },
      { english: 'I am excited to grow with your company.', gujarati: 'હું તમારી કંપની સાથે આગળ વધવા ઉત્સુક છું.' },
    ],
  },
  {
    id: 'topic-phone-call',
    title: 'Polite Phone Calls & Office Calls',
    category: 'Career & Office',
    level: 'Intermediate',
    description: {
      gujarati: 'ઓફિસ કે ક્લાયન્ટના ફોન કોલ પર નમ્ર અને સ્પષ્ટ અંગ્રેજીમાં વાત કરો.',
      hindi: 'ऑफ़िस या क्लाइंट के फ़ोन कॉल पर विनम्र और साफ़ अंग्रेज़ी में बात करें।',
      english: 'Start calls, ask people to repeat politely, and close professionally.',
    },
    openingLine:
      'Ring ring! Hello, this is Sophia calling regarding our project update. Is this a good time to speak for two minutes?',
    keyPhrases: [
      { english: 'Could you please speak a little louder?', gujarati: 'શું તમે થોડું મોટેથી બોલી શકશો?' },
      { english: 'I will check and call you back shortly.', gujarati: 'હું ચેક કરીને થોડી વારમાં કોલ કરું છું.' },
      { english: 'Thank you for your time today.', gujarati: 'આજે તમારા સમય બદલ આભાર.' },
    ],
  },
  {
    id: 'topic-restaurant-order',
    title: 'Ordering at a Restaurant',
    category: 'Social',
    level: 'Beginner',
    description: {
      gujarati: 'હોટલ કે રેસ્ટોરન્ટમાં ટેબલ માંગવું, ફૂડ ઓર્ડર કરવું અને બિલ માંગવું.',
      hindi: 'रेस्टोरेंट में टेबल मांगना, खाना ऑर्डर करना और बिल पूछना सीखें।',
      english: 'Ask for the menu, customize your food order, and request the bill.',
    },
    openingLine:
      'Good evening! Welcome to our restaurant. Here is the menu—what would you like to order for dinner tonight?',
    keyPhrases: [
      { english: 'Could I see the vegetarian menu, please?', gujarati: 'શું હું વેજ મેનુ જોઈ શકું?' },
      { english: 'Please make it medium spicy.', gujarati: 'કૃપા કરીને થોડું મીડિયમ તીખું બનાવજો.' },
      { english: 'Could we have the bill, please?', gujarati: 'શું અમને બિલ મળી શકશે?' },
    ],
  },
  {
    id: 'topic-airport-travel',
    title: 'Airport Check-in & Hotel Stay',
    category: 'Travel',
    level: 'Intermediate',
    description: {
      gujarati: 'એરપોર્ટ, ટ્રેન કે હોટલ ચેક-ઇન સમયે ઉપયોગી વાક્યોની પ્રેક્ટિસ.',
      hindi: 'एयरपोर्ट, ट्रेन या होटल चेक-इन के समय काम आने वाले वाक्यों की प्रैक्टिस।',
      english: 'Handle boarding passes, seat requests, and hotel check-in easily.',
    },
    openingLine:
      'Good afternoon! Welcome to the check-in desk. Where are you flying today, and would you prefer a window or aisle seat?',
    keyPhrases: [
      { english: 'I have a reservation under my name.', gujarati: 'મારા નામે બુકિંગ છે.' },
      { english: 'Where is the boarding gate for my flight?', gujarati: 'મારી ફ્લાઈટનો બોર્ડિંગ ગેટ ક્યાં છે?' },
      { english: 'What time is checkout tomorrow?', gujarati: 'આવતીકાલે ચેક-આઉટનો સમય શું છે?' },
    ],
  },
  {
    id: 'topic-directions',
    title: 'Asking for Directions',
    category: 'Travel',
    level: 'Beginner',
    description: {
      gujarati: 'નવા શહેરમાં રસ્તો પૂછવો અને સામેવાળાને દિશા સમજાવવી.',
      hindi: 'नए शहर में रास्ता पूछना और दिशा समझाने की आसान प्रैक्टिस।',
      english: 'Ask where places are and understand left, right, and nearby landmarks.',
    },
    openingLine:
      'Hi! Suppose you are in a new city looking for a bus stand or cafe. Try asking me for directions!',
    keyPhrases: [
      { english: 'Excuse me, how far is the station from here?', gujarati: 'માફ કરશો, અહીંથી સ્ટેશન કેટલું દૂર છે?' },
      { english: 'Go straight and turn left at the signal.', gujarati: 'સીધા જાઓ અને સિગ્નલ પર ડાબે વળો.' },
      { english: 'It is right next to the bank.', gujarati: 'તે બેંકની બિલકુલ બાજુમાં છે.' },
    ],
  },
  {
    id: 'topic-weekend-friends',
    title: 'Weekend Plans with Friends',
    category: 'Social',
    level: 'Beginner',
    description: {
      gujarati: 'મિત્રો સાથે વિકેન્ડ, મૂવી કે ફરવા જવાના પ્લાન વિશે વાતો કરો.',
      hindi: 'दोस्तों के साथ वीकेंड, मूवी या घूमने के प्लान पर बातचीत करें।',
      english: 'Chat casually about weekend plans, hobbies, and favorite movies.',
    },
    openingLine:
      'Hey! The weekend is coming up. Do you have any fun plans, or do you prefer relaxing at home?',
    keyPhrases: [
      { english: 'I am planning to meet my friends.', gujarati: 'હું મારા મિત્રોને મળવાનો પ્લાન કરું છું.' },
      { english: 'Let us watch a good movie together.', gujarati: 'ચાલો આપણે સાથે એક સરસ મૂવી જોઈએ.' },
      { english: 'What do you like doing in your free time?', gujarati: 'તમને ફ્રી ટાઈમમાં શું કરવું ગમે છે?' },
    ],
  },
  {
    id: 'topic-salary-meeting',
    title: 'Team Meetings & Salary Talk',
    category: 'Career & Office',
    level: 'Workplace Pro',
    description: {
      gujarati: 'ઓફિસ મીટિંગમાં તમારો અભિપ્રાય અને પ્રમોશન/પગાર વિશે પ્રોફેશનલ વાત કરો.',
      hindi: 'ऑफ़िस मीटिंग में राय रखना और सैलरी/प्रमोशन पर प्रोफेशनल बात करना सीखें।',
      english: 'Present ideas diplomatically and negotiate compensation confidently.',
    },
    openingLine:
      'Thanks for scheduling this meeting. Walk me through your key achievements this quarter and what you would like to discuss.',
    keyPhrases: [
      { english: 'Based on my recent contributions...', gujarati: 'મારા તાજેતરના યોગદાનના આધારે...' },
      { english: 'From my perspective, we should prioritize...', gujarati: 'મારા દૃષ્ટિકોણથી આપણે પ્રાથમિકતા આપવી જોઈએ...' },
      { english: 'I appreciate the opportunity to grow here.', gujarati: 'અહીં આગળ વધવાની તક બદલ હું આભારી છું.' },
    ],
  },
  {
    id: 'topic-banking-money',
    title: 'Bank Visit & Digital Payments',
    category: 'Daily Life',
    level: 'Intermediate',
    description: {
      gujarati: 'બેંકમાં ખાતું ખોલાવવું, ATM/UPI સમસ્યા સમજાવવી કે લોન વિશે પૂછવું.',
      hindi: 'बैंक में अकाउंट, ATM/UPI समस्या या पेमेंट के बारे में साफ़ अंग्रेज़ी बोलें।',
      english: 'Explain bank account issues, failed transfers, or card requests clearly.',
    },
    openingLine:
      'Good morning! Welcome to Eye Connect Bank. How can I help you with your account today?',
    keyPhrases: [
      { english: 'My online payment failed but money was deducted.', gujarati: 'મારું ઓનલાઈન પેમેન્ટ ફેલ થયું પણ પૈસા કપાઈ ગયા.' },
      { english: 'I would like to update my mobile number.', gujarati: 'હું મારો મોબાઈલ નંબર અપડેટ કરવા માંગું છું.' },
      { english: 'How long will the refund take?', gujarati: 'રિફંડ આવવામાં કેટલો સમય લાગશે?' },
    ],
  },
];

function getDailyIndex(length: number): number {
  const now = new Date();
  const dayKey = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return dayKey % length;
}

interface Props {
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  onStartTopicChat: (topic: {
    title: string;
    context: string;
    openingLine: string;
    keyPhrases?: string[];
    goal?: string;
  }) => void;
}

const CATEGORIES: Array<'All' | DailyTopicItem['category']> = [
  'All',
  'Daily Life',
  'Career & Office',
  'Travel',
  'Social',
];

export function TopicStudio({ motherTongue, level, apiKeyHeader, onStartTopicChat }: Props) {
  const baseDailyIdx = useMemo(() => getDailyIndex(DAILY_TOPIC_BANK.length), []);
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const [customTopic, setCustomTopic] = useState('');
  const [category, setCategory] = useState<'All' | DailyTopicItem['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const todayTopic = DAILY_TOPIC_BANK[(baseDailyIdx + shuffleOffset) % DAILY_TOPIC_BANK.length];
  const todayDateLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DAILY_TOPIC_BANK.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.english.toLowerCase().includes(q) ||
        t.description.gujarati.toLowerCase().includes(q)
      );
    });
  }, [category, searchQuery]);

  function launchTopic(t: DailyTopicItem) {
    onStartTopicChat({
      title: t.title,
      context: `Daily Topic Practice: "${t.title}" (${t.category}, ${t.level}). Help the learner speak step by step with short clear sentences and gentle fixes. Use Google Search if they ask factual questions about this topic.`,
      openingLine: t.openingLine,
      keyPhrases: t.keyPhrases.map((p) => p.english),
      goal: `Have a natural 3-5 turn voice or text chat about "${t.title}".`,
    });
  }

  function handleCustomStart(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = customTopic.trim();
    if (!cleaned) return;
    onStartTopicChat({
      title: cleaned,
      context: `Custom Topic Practice requested by learner: "${cleaned}" (${level} level). Explain simple useful phrases if helpful, answer ANY question about "${cleaned}" (use Google Search when helpful for real-world/current facts), and guide a friendly English speaking conversation.`,
      openingLine: `Awesome choice! Let us talk about "${cleaned}". First, tell me in simple English or Gujarati: what would you like to know or practice about ${cleaned}?`,
      goal: `Speak confidently about "${cleaned}" in chat or voice.`,
    });
    setCustomTopic('');
  }

  return (
    <div className="space-y-5 min-w-0 w-full">
      {/* Custom Any-Topic Launcher */}
      <form
        onSubmit={handleCustomStart}
        className="hero-portal-surface rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-[var(--surface-glass-strong)] px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Any Topic — Chat or Voice with Sophia
          </div>
          <span className="text-xs font-semibold text-[var(--text-muted)] flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-amber-500" />
            {todayDateLabel}
          </span>
        </div>

        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            Speak on Any Topic You Want
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Type any topic in English, Gujarati, or Gujlish (e.g. cricket match, visa interview,
            bike repairing, stock market) and start chatting or speaking live with Sophia!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g., Salary discussion, Visa interview, Cricket news, Festival..."
              className="w-full h-11 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!customTopic.trim()}
            className="genz-gradient-btn h-11 shrink-0 rounded-2xl px-5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Mic className="h-4 w-4" />
            Start Topic Chat
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>

      {/* Today's Featured Daily Topic */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-500/15 border border-amber-400/35 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Today’s Daily Topic
              </span>
              <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-cyan-300">
                {todayTopic.category}
              </span>
              <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {todayTopic.level}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {todayTopic.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {todayTopic.description[motherTongue]}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShuffleOffset((v) => v + 1)}
              className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Next Topic
            </button>
            <button
              type="button"
              onClick={() => launchTopic(todayTopic)}
              className="genz-gradient-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Practice Now
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {todayTopic.keyPhrases.map((p) => (
            <div
              key={p.english}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] p-3.5 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">{p.english}</div>
                {motherTongue !== 'english' && (
                  <div className="mt-1 text-[11px] text-[var(--text-muted)]">{p.gujarati}</div>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await playSpeechAudio({ text: p.english, apiKeyHeader });
                }}
                className="self-start inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 dark:text-cyan-300 hover:bg-indigo-500/20 transition"
              >
                <Volume2 className="h-3 w-3" />
                Listen
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Topic Library with Filter & Search */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === c
                    ? 'genz-gradient-btn'
                    : 'border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics..."
              className="h-9 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTopics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => launchTopic(topic)}
              className="group glass-bento rounded-2xl p-4 text-left flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                    {topic.category}
                  </span>
                  <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                    {topic.level === 'Workplace Pro' ? 'Advance' : topic.level}
                  </span>
                </div>
                <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {topic.title}
                </div>
                <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                  {topic.description[motherTongue]}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-cyan-300 pt-1">
                <span>Chat &amp; Voice</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
