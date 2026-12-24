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

export const LESSONS: LessonData[] = [
  {
    id: 'day-1-self-intro-zero',
    day: 1,
    title: 'Self-Introduction & Greetings (Zero Start)',
    level: 'Beginner',
    durationMinutes: 15,
    patternFormula: 'Hello! I am [Name]. I am from [City]. I work / study as ...',
    patternDescription: {
      gujarati:
        'બિલકુલ શરૂઆતથી અંગ્રેજી બોલવા માટે માત્ર 3 નાના વાક્યો શીખો: તમારું નામ ("I am..."), તમારું શહેર ("I am from..."), અને તમે શું કરો છો ("I work as..." અથવા "I am a student").',
      hindi:
        'बिल्कुल शुरुआत से अंग्रेज़ी बोलने के लिए बस 3 छोटे वाक्य सीखें: आपका नाम ("I am..."), आपका शहर ("I am from..."), और आपका काम ("I work as..." या "I am a student").',
      english:
        'Start speaking English from zero using three easy building blocks: your name, your city, and what you do.',
    },
    examples: [
      {
        english: 'Hello! My name is Kuldip, and I am from Gujarat.',
        gujarati: 'નમસ્તે! મારું નામ કુલદીપ છે અને હું ગુજરાતથી છું.',
        hindi: 'नमस्ते! मेरा नाम कुलदीप है और मैं गुजरात से हूँ।',
        highlight: 'My name is',
      },
      {
        english: 'I am a beginner, and I am learning English.',
        gujarati: 'હું હજી શરૂઆત કરી રહ્યો છું અને હું અંગ્રેજી શીખી રહ્યો છું.',
        hindi: 'मैं अभी शुरुआत कर रहा हूँ और अंग्रेज़ी सीख रहा हूँ।',
        highlight: 'I am learning',
      },
      {
        english: 'Nice to meet you! How are you today?',
        gujarati: 'તમને મળીને આનંદ થયો! આજે તમે કેમ છો?',
        hindi: 'आपसे मिलकर अच्छा लगा! आज आप कैसे हैं?',
        highlight: 'Nice to meet you',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'હું અમદાવાદથી છું અને હું અંગ્રેજી શીખી રહ્યો છું.',
        hindi: 'मैं अहमदाबाद से हूँ और मैं अंग्रेज़ी सीख रहा हूँ।',
        english: 'Arrange the words to introduce yourself simply.',
      },
      targetSentence: 'I am from Ahmedabad and learning English',
      hint: 'Start with "I am from..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'નમસ્તે! મારું નામ રાજ છે અને હું સુરતથી છું.',
          hindi: 'नमस्ते! मेरा नाम राज है और मैं सूरत से हूँ।',
          english: 'Say hello, your name is Raj, and you are from Surat.',
        },
        expectedMeaning: 'Hello! My name is Raj and I am from Surat.',
        sampleAnswer: 'Hello! My name is Raj, and I am from Surat.',
      },
      {
        prompt: {
          gujarati: 'હું દરરોજ થોડું થોડું અંગ્રેજી બોલવાની પ્રેક્ટિસ કરું છું.',
          hindi: 'मैं हर दिन थोड़ा-थोड़ा अंग्रेज़ी बोलने का अभ्यास करता हूँ।',
          english: 'Say that you practice speaking a little English every day.',
        },
        expectedMeaning: 'I practice speaking a little English every day.',
        sampleAnswer: 'I practice speaking a little English every day.',
      },
    ],
    speakingPrompt: {
      topic: 'Introduce Yourself in 3 Simple Lines',
      question: 'Tell Sophia your name, your city, and one thing you like.',
      gujaratiHint: 'માત્ર 3 નાના વાક્યો બોલો: તમારું નામ, તમારું શહેર અને તમને શું ગમે છે.',
      hindiHint: 'बस 3 छोटे वाक्य बोलें: आपका नाम, शहर और आपको क्या पसंद है।',
      targetWords: ['My name is', 'I am from', 'I like', 'Nice to meet you'],
    },
  },
  {
    id: 'day-2-simple-actions',
    day: 2,
    title: 'Small Action Sentences (I go, I eat, I work)',
    level: 'Beginner',
    durationMinutes: 15,
    patternFormula: 'I + Action Word + Object (e.g., I drink tea. I go to work.)',
    patternDescription: {
      gujarati:
        'લાંબા વાક્યોની ચિંતા ન કરો! રોજિંદા નાના વાક્યો માત્ર 3-4 શબ્દોથી બને છે: "I + ક્રિયાપદ + વસ્તુ". જેમ કે: I drink water, I go home, I like tea.',
      hindi:
        'लंबे वाक्यों की चिंता न करें! रोज़ के छोटे वाक्य सिर्फ़ 3-4 शब्दों से बनते हैं: "I + क्रिया + वस्तु" (जैसे I drink water, I go home).',
      english:
        'Build confidence fast by speaking short 3-4 word action sentences for things you do every day.',
    },
    examples: [
      {
        english: 'I wake up early and drink hot tea.',
        gujarati: 'હું વહેલો ઉઠું છું અને ગરમ ચા પીઉં છું.',
        hindi: 'मैं जल्दी उठता हूँ और गरम चाय पीता हूँ।',
        highlight: 'drink hot tea',
      },
      {
        english: 'I go to the market in the evening.',
        gujarati: 'હું સાંજે બજારમાં જાઉં છું.',
        hindi: 'मैं शाम को बाज़ार जाता हूँ।',
        highlight: 'go to the market',
      },
      {
        english: 'I do not know this word, please help me.',
        gujarati: 'મને આ શબ્દ નથી આવડતો, કૃપા કરીને મદદ કરો.',
        hindi: 'मुझे यह शब्द नहीं आता, कृपया मेरी मदद करें।',
        highlight: 'do not know',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'હું સવારે મારા કામ પર જાઉં છું.',
        hindi: 'मैं सुबह अपने काम पर जाता हूँ।',
        english: 'Arrange the words to say you go to work in the morning.',
      },
      targetSentence: 'I go to work in the morning',
      hint: 'Start with "I go to..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'હું સાંજે મારા મિત્રોને મળું છું.',
          hindi: 'मैं शाम को अपने दोस्तों से मिलता हूँ।',
          english: 'Say that you meet your friends in the evening.',
        },
        expectedMeaning: 'I meet my friends in the evening.',
        sampleAnswer: 'I meet my friends in the evening.',
      },
      {
        prompt: {
          gujarati: 'મને આ ગીત ખૂબ ગમે છે.',
          hindi: 'मुझे यह गाना बहुत पसंद है।',
          english: 'Say that you like this song very much.',
        },
        expectedMeaning: 'I like this song very much.',
        sampleAnswer: 'I really like this song.',
      },
    ],
    speakingPrompt: {
      topic: '3 Things You Do Today',
      question: 'Tell Sophia 3 simple things you do today using short sentences.',
      gujaratiHint: 'આજે તમે જે કરો છો તેમાંથી 3 નાની વાતો સરળ અંગ્રેજીમાં કહો (જેમ કે "I eat...", "I work...").',
      hindiHint: 'आज आप जो करते हैं उनमें से 3 छोटी बातें आसान अंग्रेज़ी में बोलें।',
      targetWords: ['I wake up', 'I eat', 'I go', 'I like'],
    },
  },
  {
    id: 'day-3-asking-questions',
    day: 3,
    title: 'Asking Simple Questions (What, Where, How)',
    level: 'Beginner',
    durationMinutes: 15,
    patternFormula: 'What / Where / How + is / do you / can I ...?',
    patternDescription: {
      gujarati:
        'સામેવાળાને પ્રશ્ન પૂછવો ખૂબ જ સહેલો છે: "What" (શું), "Where" (ક્યાં), "When" (ક્યારે), "How much" (કેટલું), અને "Can you" (શું તમે કરી શકો?).',
      hindi:
        'सवाल पूछना बहुत आसान है: "What" (क्या), "Where" (कहाँ), "When" (कब), "How much" (कितना), और "Can you" (क्या आप कर सकते हैं?).',
      english:
        'Master the five everyday question starters—What, Where, When, How much, and Can you—to handle real situations independently.',
    },
    examples: [
      {
        english: 'Excuse me, where is the railway station?',
        gujarati: 'માફ કરશો, રેલવે સ્ટેશન ક્યાં છે?',
        hindi: 'माफ़ कीजिए, रेलवे स्टेशन कहाँ है?',
        highlight: 'where is',
      },
      {
        english: 'What does this English word mean?',
        gujarati: 'આ અંગ્રેજી શબ્દનો અર્થ શું થાય છે?',
        hindi: 'इस अंग्रेज़ी शब्द का मतलब क्या है?',
        highlight: 'What does',
      },
      {
        english: 'How much does this shirt cost?',
        gujarati: 'આ શર્ટની કિંમત કેટલી છે?',
        hindi: 'इस शर्ट की कीमत कितनी है?',
        highlight: 'How much',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'તમે ક્યાં રહો છો?',
        hindi: 'आप कहाँ रहते हैं?',
        english: 'Ask someone where they live.',
      },
      targetSentence: 'Where do you live right now',
      hint: 'Start with "Where do you..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'તમારું નામ શું છે?',
          hindi: 'आपका नाम क्या है?',
          english: 'Ask someone what their name is.',
        },
        expectedMeaning: 'What is your name?',
        sampleAnswer: 'What is your name?',
      },
      {
        prompt: {
          gujarati: 'શું તમે ધીમે બોલી શકો છો?',
          hindi: 'क्या आप धीरे बोल सकते हैं?',
          english: 'Ask someone politely if they can speak slowly.',
        },
        expectedMeaning: 'Can you speak slowly, please?',
        sampleAnswer: 'Can you please speak slowly?',
      },
    ],
    speakingPrompt: {
      topic: 'Asking Questions Politely',
      question: 'Imagine you are visiting a new city. Ask Sophia 2 simple questions about food or directions.',
      gujaratiHint: 'ધારો કે તમે નવા શહેરમાં છો—રસ્તો કે જમવાનું પૂછવા 2 સરળ પ્રશ્નો અંગ્રેજીમાં પૂછો.',
      hindiHint: 'मान लीजिए आप नए शहर में हैं—रास्ता या खाने के बारे में 2 आसान सवाल पूछें।',
      targetWords: ['Excuse me', 'Where is', 'How much', 'Can you'],
    },
  },
  {
    id: 'day-4-shopping-everyday',
    day: 4,
    title: 'Shopping, Time & Daily Needs',
    level: 'Beginner',
    durationMinutes: 20,
    patternFormula: 'I need ... / Do you have ...? / It is ... o’clock.',
    patternDescription: {
      gujarati:
        'દુકાને ખરીદી કરતી વખતે કે જરૂરિયાત જણાવતી વખતે "I need..." (મને જોઈએ છે) અને "Do you have..." (શું તમારી પાસે છે?) સૌથી વધુ વપરાય છે.',
      hindi:
        'दुकान पर या ज़रूरत बताते समय "I need..." (मुझे चाहिए) और "Do you have..." (क्या आपके पास है?) सबसे ज़्यादा काम आते हैं।',
      english:
        'Use "I need...", "I want...", and "Do you have...?" to buy groceries, order food, and tell time smoothly.',
    },
    examples: [
      {
        english: 'Do you have fresh milk and bread today?',
        gujarati: 'શું આજે તમારી પાસે તાજું દૂધ અને બ્રેડ છે?',
        hindi: 'क्या आज आपके पास ताज़ा दूध और ब्रेड है?',
        highlight: 'Do you have',
      },
      {
        english: 'I need a medicine for my headache.',
        gujarati: 'મને માથાના દુખાવાની દવા જોઈએ છે.',
        hindi: 'मुझे सिरदर्द की दवाई चाहिए।',
        highlight: 'I need',
      },
      {
        english: 'What time does the shop open tomorrow?',
        gujarati: 'આવતીકાલે દુકાન કેટલા વાગ્યે ખુલશે?',
        hindi: 'कल दुकान कितने बजे खुलेगी?',
        highlight: 'What time',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'મને એક ગ્લાસ ઠંડુ પાણી જોઈએ છે.',
        hindi: 'मुझे एक गिलास ठंडा पानी चाहिए।',
        english: 'Arrange the words to ask for a glass of cold water.',
      },
      targetSentence: 'I need a glass of cold water',
      hint: 'Start with "I need..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'અત્યારે કેટલા વાગ્યા છે?',
          hindi: 'अभी कितने बजे हैं?',
          english: 'Ask what time it is right now.',
        },
        expectedMeaning: 'What time is it right now?',
        sampleAnswer: 'What time is it now?',
      },
      {
        prompt: {
          gujarati: 'શું હું ઓનલાઈન પેમેન્ટ કરી શકું છું?',
          hindi: 'क्या मैं ऑनलाइन पेमेंट कर सकता हूँ?',
          english: 'Ask if you can pay online.',
        },
        expectedMeaning: 'Can I pay online?',
        sampleAnswer: 'Can I pay online?',
      },
    ],
    speakingPrompt: {
      topic: 'At a Local Shop',
      question: 'Pretend you are at a medical store or grocery shop. Ask for 2 items and ask the total price.',
      gujaratiHint: 'દુકાન પર જઈને 2 વસ્તુ માંગો અને કુલ કેટલા પૈસા થયા તે પૂછો.',
      hindiHint: 'दुकान पर जाकर 2 चीज़ें मांगें और कुल कीमत पूछें।',
      targetWords: ['Do you have', 'I need', 'How much', 'online'],
    },
  },
  {
    id: 'day-5-daily-routine',
    day: 5,
    title: 'Talking About Daily Habits & Work',
    level: 'Beginner',
    durationMinutes: 20,
    patternFormula: 'Subject + usually / always + Base Verb (+ s/es)',
    patternDescription: {
      gujarati:
        'રોજિંદી આદતો અને રૂટિન કહેવા માટે "usually" અથવા "always" સાથે Simple Present Tense વાપરાય છે. I/You/We/They સાથે verb નું મૂળ રૂપ અને He/She/It સાથે s/es લાગે છે.',
      hindi:
        'रोज़मर्रा की आदतें और रूटीन बताने के लिए "usually" या "always" के साथ Simple Present Tense का उपयोग होता है। He/She/It के साथ verb में s/es लगता है।',
      english:
        'Use Simple Present with frequency words like "usually" or "always" to talk naturally about your daily routine and regular habits.',
    },
    examples: [
      {
        english: 'I usually wake up at 6:30 AM and check my messages.',
        gujarati: 'હું સામાન્ય રીતે સવારે 6:30 વાગ્યે ઉઠું છું અને મારા મેસેજ જોઉં છું.',
        hindi: 'मैं आमतौर पर सुबह 6:30 बजे उठता हूँ और अपने मैसेज देखता हूँ।',
        highlight: 'usually wake up',
      },
      {
        english: 'She always prepares her presentation before the meeting.',
        gujarati: 'તે હંમેશા મીટિંગ પહેલાં પોતાનું પ્રેઝન્ટેશન તૈયાર કરે છે.',
        hindi: 'वह हमेशा मीटिंग से पहले अपनी प्रेज़ेंटेशन तैयार करती है।',
        highlight: 'always prepares',
      },
      {
        english: 'We normally have lunch together at 1 o’clock.',
        gujarati: 'અમે સામાન્ય રીતે 1 વાગ્યે સાથે લંચ કરીએ છીએ.',
        hindi: 'हम आम तौर पर 1 बजे साथ में लंच करते हैं।',
        highlight: 'normally have',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'હું સામાન્ય રીતે 9 વાગ્યે ઓફિસે પહોંચું છું.',
        hindi: 'मैं आमतौर पर 9 बजे ऑफिस पहुँचता हूँ।',
        english: 'Arrange the words to describe reaching the office at 9 AM.',
      },
      targetSentence: 'I usually reach the office at 9 AM',
      hint: 'Start with "I usually..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'હું રોજ સવારે 20 મિનિટ અંગ્રેજી બોલવાની પ્રેક્ટિસ કરું છું.',
          hindi: 'मैं रोज़ सुबह 20 मिनट अंग्रेज़ी बोलने का अभ्यास करता हूँ।',
          english: 'Say that you practice speaking English for 20 minutes every morning.',
        },
        expectedMeaning: 'I practice speaking English for 20 minutes every morning.',
        sampleAnswer: 'I practice speaking English for 20 minutes every morning.',
      },
      {
        prompt: {
          gujarati: 'મારા બોસ સામાન્ય રીતે 10 વાગ્યે ટીમ કૉલ કરે છે.',
          hindi: 'मेरे बॉस आमतौर पर 10 बजे टीम कॉल करते हैं।',
          english: 'Say that your boss usually holds a team call at 10 AM.',
        },
        expectedMeaning: 'My boss usually has a team call at 10 AM.',
        sampleAnswer: 'My boss usually has a team call at 10 o’clock.',
      },
    ],
    speakingPrompt: {
      topic: 'Your Morning Routine',
      question: 'Tell Eye Connect what your typical morning looks like from waking up to starting work or study.',
      gujaratiHint: 'સવારે ઉઠવાથી લઈને કામ/કોલેજ શરૂ થાય ત્યાં સુધી તમે શું કરો છો તે 3-4 વાક્યોમાં બોલો.',
      hindiHint: 'सुबह उठने से लेकर काम शुरू करने तक आप क्या करते हैं, 3-4 वाक्यों में बोलें।',
      targetWords: ['usually', 'wake up', 'breakfast', 'start work'],
    },
  },
  {
    id: 'day-6-polite-requests',
    day: 6,
    title: 'Polite Requests & Asking for Help',
    level: 'Beginner',
    durationMinutes: 20,
    patternFormula: 'Could you please + Base Verb ...? / Would you mind + Verb-ing ...?',
    patternDescription: {
      gujarati:
        'કોઈને વિનમ્રતાથી મદદ માંગવા માટે "Give me..." ને બદલે "Could you please..." અથવા "Would you mind..." વાપરવાથી તમારું અંગ્રેજી ખૂબ જ પ્રોફેશનલ અને નમ્ર લાગે છે.',
      hindi:
        'किसी से विनम्रता से मदद मांगने के लिए "Give me..." की जगह "Could you please..." या "Would you mind..." का इस्तेमाल करें।',
      english:
        'Replace direct commands with "Could you please..." or "Would you mind..." to sound polite, friendly, and confident in daily and office conversations.',
    },
    examples: [
      {
        english: 'Could you please share that document with me?',
        gujarati: 'શું તમે કૃપા કરીને તે ડોક્યુમેન્ટ મારી સાથે શેર કરી શકશો?',
        hindi: 'क्या आप कृपया वह डॉक्यूमेंट मेरे साथ शेयर कर सकते हैं?',
        highlight: 'Could you please share',
      },
      {
        english: 'Would you mind speaking a little slower?',
        gujarati: 'શું તમને થોડું ધીમે બોલવામાં વાંધો નહીં આવે?',
        hindi: 'क्या आप थोड़ा धीरे बोलने का कष्ट करेंगे?',
        highlight: 'Would you mind speaking',
      },
      {
        english: 'Could you help me understand this step?',
        gujarati: 'શું તમે મને આ સ્ટેપ સમજવામાં મદદ કરી શકશો?',
        hindi: 'क्या आप मुझे यह स्टेप समझने में मदद कर सकते हैं?',
        highlight: 'Could you help me',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'શું તમે કૃપા કરીને તે ફરીથી સમજાવી શકશો?',
        hindi: 'क्या आप कृपया उसे फिर से समझा सकते हैं?',
        english: 'Politely ask someone to explain something one more time.',
      },
      targetSentence: 'Could you please explain that one more time',
      hint: 'Begin with "Could you please..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'શું તમે કૃપા કરીને મને મીટિંગની લિંક મોકલી શકશો?',
          hindi: 'क्या आप कृपया मुझे मीटिंग का लिंक भेज सकते हैं?',
          english: 'Politely ask someone to send you the meeting link.',
        },
        expectedMeaning: 'Could you please send me the meeting link?',
        sampleAnswer: 'Could you please send me the meeting link?',
      },
      {
        prompt: {
          gujarati: 'શું તમને દરવાજો ખુલ્લો રાખવામાં વાંધો છે?',
          hindi: 'क्या आपको दरवाज़ा खुला रखने में कोई दिक्कत है?',
          english: 'Use "Would you mind..." to ask someone to keep the door open.',
        },
        expectedMeaning: 'Would you mind keeping the door open?',
        sampleAnswer: 'Would you mind keeping the door open?',
      },
    ],
    speakingPrompt: {
      topic: 'Asking a Colleague for Help',
      question: 'Imagine you are new at work and need help finding a file or understanding a task. Ask Eye Connect politely.',
      gujaratiHint: 'નવી ઓફિસમાં સહકર્મી પાસે ફાઇલ કે કામ સમજવા માટે વિનમ્ર મદદ માંગો.',
      hindiHint: 'नए ऑफिस में सहकर्मी से फ़ाइल या काम समझने के लिए विनम्रता से मदद मांगें।',
      targetWords: ['Could you please', 'Would you mind', 'appreciate', 'help me'],
    },
  },
  {
    id: 'day-7-past-experiences',
    day: 7,
    title: 'Sharing Past Stories & Weekend Plans',
    level: 'Intermediate',
    durationMinutes: 20,
    patternFormula: 'Yesterday / Last weekend + Subject + Past Verb (V2) ...',
    patternDescription: {
      gujarati:
        'ભૂતકાળની ઘટના કે વિકેન્ડ વિશે વાત કરતી વખતે Past Tense (V2 — went, saw, finished, met) વપરાય છે. "Did" સાથે હંમેશા Verb નું પહેલું રૂપ (V1) આવે છે.',
      hindi:
        'बीती घटना या वीकेंड के बारे में बात करते समय Past Tense (V2 — went, saw, finished) का प्रयोग होता है। "Did" के साथ हमेशा V1 आता है।',
      english:
        'Use Simple Past (V2) for completed events at a specific past time, and remember to switch back to the base verb after "did" or "didn’t".',
    },
    examples: [
      {
        english: 'I visited my relatives in Ahmedabad last weekend.',
        gujarati: 'ગયા વિકેન્ડમાં હું અમદાવાદમાં મારા સંબંધીઓને મળવા ગયો હતો.',
        hindi: 'पिछले वीकेंड मैं अहमदाबाद में अपने रिश्तेदारों से मिलने गया था।',
        highlight: 'visited',
      },
      {
        english: 'We didn’t get time to finish the report yesterday.',
        gujarati: 'ગઈકાલે અમને રિપોર્ટ પૂરો કરવાનો સમય મળ્યો નહોતો.',
        hindi: 'कल हमें रिपोर्ट पूरी करने का समय नहीं मिला।',
        highlight: 'didn’t get',
      },
      {
        english: 'Actually, it turned out much better than I expected.',
        gujarati: 'ખરેખર, તે મારી અપેક્ષા કરતાં ઘણું સારું નીકળ્યું.',
        hindi: 'दरअसल, यह मेरी उम्मीद से कहीं बेहतर रहा।',
        highlight: 'turned out',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'ગઈકાલે મેં સમયસર મારો પ્રોજેક્ટ પૂરો કરી દીધો.',
        hindi: 'कल मैंने समय पर अपना प्रोजेक्ट पूरा कर लिया।',
        english: 'Build a past-tense sentence about finishing a project on time.',
      },
      targetSentence: 'I finished my project on time yesterday',
      hint: 'Subject + past verb + object + time.',
    },
    translations: [
      {
        prompt: {
          gujarati: 'ગયા રવિવારે અમે એક સરસ ગુજરાતી રેસ્ટોરન્ટમાં ડિનર લીધું.',
          hindi: 'पिछले रविवार हमने एक अच्छे रेस्टोरेंट में डिनर किया।',
          english: 'Say that you had dinner at a nice restaurant last Sunday.',
        },
        expectedMeaning: 'Last Sunday, we had dinner at a nice restaurant.',
        sampleAnswer: 'We had dinner at a nice restaurant last Sunday.',
      },
      {
        prompt: {
          gujarati: 'શું તમે ગઈકાલે ક્લાયન્ટને ઈમેલ મોકલ્યો હતો?',
          hindi: 'क्या आपने कल क्लाइंट को ईमेल भेजा था?',
          english: 'Ask if they sent the email to the client yesterday.',
        },
        expectedMeaning: 'Did you send the email to the client yesterday?',
        sampleAnswer: 'Did you send the email to the client yesterday?',
      },
    ],
    speakingPrompt: {
      topic: 'How Was Your Weekend?',
      question: 'Describe something enjoyable or challenging you did recently—what happened and how did you feel?',
      gujaratiHint: 'તાજેતરના વિકેન્ડ કે કોઈ ખાસ દિવસ વિશે 4-5 વાક્યો ભૂતકાળમાં બોલો.',
      hindiHint: 'हाल के वीकेंड या किसी खास दिन के बारे में 4-5 वाक्य भूतकाल में बोलें।',
      targetWords: ['last weekend', 'actually', 'enjoyed', 'turned out'],
    },
  },
  {
    id: 'day-8-future-plans',
    day: 8,
    title: 'Talking About Future Plans & Goals',
    level: 'Intermediate',
    durationMinutes: 20,
    patternFormula: 'I am going to + Base Verb / Next week, I will ...',
    patternDescription: {
      gujarati:
        'ભવિષ્યના પ્લાન કે ઈરાદા કહેવા માટે "I am going to..." (નક્કી કરેલો પ્લાન) અથવા "I will..." (હમણાં નક્કી કરેલું કામ) વાપરો.',
      hindi:
        'भविष्य के प्लान बताने के लिए "I am going to..." (पक्का प्लान) या "I will..." (तुरंत लिया गया फ़ैसला) का उपयोग करें।',
      english:
        'Use "going to" for planned future actions and "will" for quick decisions or promises.',
    },
    examples: [
      {
        english: 'I am going to practice English for 15 minutes tonight.',
        gujarati: 'આજે રાત્રે હું 15 મિનિટ અંગ્રેજીની પ્રેક્ટિસ કરવાનો છું.',
        hindi: 'आज रात मैं 15 मिनट अंग्रेज़ी का अभ्यास करने वाला हूँ।',
        highlight: 'am going to practice',
      },
      {
        english: 'Next month, we will visit our family in Vadodara.',
        gujarati: 'આવતા મહિને અમે વડોદરામાં અમારા પરિવારને મળવા જઈશું.',
        hindi: 'अगले महीने हम वडोदरा में अपने परिवार से मिलने जाएँगे।',
        highlight: 'will visit',
      },
      {
        english: 'Don’t worry, I will send you the details soon.',
        gujarati: 'ચિંતા ન કરો, હું તમને જલ્દી વિગતો મોકલી દઈશ.',
        hindi: 'चिंता न करें, मैं आपको जल्द ही जानकारी भेज दूँगा।',
        highlight: 'will send',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'આવતા મહિને હું એક નવી સ્કિલ શીખવાનો છું.',
        hindi: 'अगले महीने मैं एक नई स्किल सीखने वाला हूँ।',
        english: 'Talk about learning a new skill next month.',
      },
      targetSentence: 'I am going to learn a new skill',
      hint: 'Start with "I am going to..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'હું આવતીકાલે સવારે વહેલો ઉઠીશ.',
          hindi: 'मैं कल सुबह जल्दी उठूँगा।',
          english: 'Say that you will wake up early tomorrow morning.',
        },
        expectedMeaning: 'I will wake up early tomorrow morning.',
        sampleAnswer: 'I will wake up early tomorrow morning.',
      },
      {
        prompt: {
          gujarati: 'આ વિકેન્ડમાં અમે એક મૂવી જોવા જવાના છીએ.',
          hindi: 'इस वीकेंड हम एक फ़िल्म देखने जाने वाले हैं।',
          english: 'Use "going to" to say you plan to watch a movie this weekend.',
        },
        expectedMeaning: 'We are going to watch a movie this weekend.',
        sampleAnswer: 'We are going to watch a movie this weekend.',
      },
    ],
    speakingPrompt: {
      topic: 'Your Next 6 Months Goal',
      question: 'What are 2 things you plan to achieve or learn in the next few months?',
      gujaratiHint: 'આવનારા મહિનાઓમાં તમે શું કરવા માંગો છો તે "I am going to..." અને "I will..." થી બોલો.',
      hindiHint: 'आने वाले महीनों में आप क्या करने वाले हैं, "I am going to..." और "I will..." से बोलें।',
      targetWords: ['going to', 'will', 'next month', 'improve'],
    },
  },
  {
    id: 'day-9-reasons-feelings',
    day: 9,
    title: 'Giving Reasons & Natural Conversations',
    level: 'Intermediate',
    durationMinutes: 20,
    patternFormula: 'Sentence + because + Reason / Actually, I feel ...',
    patternDescription: {
      gujarati:
        'વાતચીતને લાંબી અને રસપ્રદ બનાવવા માટે માત્ર "Yes/No" કહેવાને બદલે "because" (કારણ કે), "so" (તેથી), અને "actually" (ખરેખર) જોડીને કારણ સમજાવો.',
      hindi:
        'बातचीत को स्वाभाविक बनाने के लिए सिर्फ़ "Yes/No" बोलने के बजाय "because" (क्योंकि), "so" (इसलिए) और "actually" जोड़ें।',
      english:
        'Upgrade short answers into natural conversations by connecting ideas with "because", "so", and "actually".',
    },
    examples: [
      {
        english: 'I love morning walks because the air feels fresh.',
        gujarati: 'મને સવારની વોક ગમે છે કારણ કે હવા તાજી લાગે છે.',
        hindi: 'मुझे सुबह की सैर पसंद है क्योंकि हवा ताज़ी लगती है।',
        highlight: 'because',
      },
      {
        english: 'It was raining heavily, so I took an auto.',
        gujarati: 'ભારે વરસાદ પડી રહ્યો હતો, તેથી મેં રિક્ષા કરી.',
        hindi: 'तेज़ बारिश हो रही थी, इसलिए मैंने ऑटो लिया।',
        highlight: 'so',
      },
      {
        english: 'Actually, I felt nervous at first, but now I feel better.',
        gujarati: 'ખરેખર, શરૂઆતમાં મને ગભરાટ થયો, પણ હવે સારું લાગે છે.',
        hindi: 'दरअसल, शुरू में मुझे घबराहट हुई, लेकिन अब बेहतर लग रहा है।',
        highlight: 'Actually',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'હું અંગ્રેજી શીખું છું કારણ કે મને વધુ સારી નોકરી જોઈએ છે.',
        hindi: 'मैं अंग्रेज़ी सीखता हूँ क्योंकि मुझे बेहतर नौकरी चाहिए।',
        english: 'Connect learning English with the reason using "because".',
      },
      targetSentence: 'I learn English because I want a better job',
      hint: 'Use "because" in the middle.',
    },
    translations: [
      {
        prompt: {
          gujarati: 'હું આજે થાકી ગયો છું કારણ કે આજે ઘણું કામ હતું.',
          hindi: 'मैं आज थक गया हूँ क्योंकि आज बहुत काम था।',
          english: 'Say you are tired today because there was a lot of work.',
        },
        expectedMeaning: 'I am tired today because there was a lot of work.',
        sampleAnswer: 'I am tired today because I had a lot of work.',
      },
      {
        prompt: {
          gujarati: 'રસ્તામાં ટ્રાફિક હતો, તેથી હું થોડો મોડો પડ્યો.',
          hindi: 'रास्ते में ट्रैफ़िक था, इसलिए मैं थोड़ा लेट हो गया।',
          english: 'Use "so" to say there was traffic, so you arrived a bit late.',
        },
        expectedMeaning: 'There was traffic on the road, so I am a little late.',
        sampleAnswer: 'There was heavy traffic, so I arrived a little late.',
      },
    ],
    speakingPrompt: {
      topic: 'Why Are You Learning English?',
      question: 'Explain why speaking English matters to you and how it will help your life or career.',
      gujaratiHint: '"because" અને "so" વાપરીને કહો કે તમે અંગ્રેજી કેમ શીખી રહ્યા છો.',
      hindiHint: '"because" और "so" का उपयोग करके बताएं कि आप अंग्रेज़ी क्यों सीख रहे हैं।',
      targetWords: ['because', 'so', 'actually', 'confident'],
    },
  },
  {
    id: 'day-10-opinions-meetings',
    day: 10,
    title: 'Giving Confident Opinions in Meetings',
    level: 'Workplace Pro',
    durationMinutes: 20,
    patternFormula: 'From my perspective, ... / I’d suggest + Verb-ing ...',
    patternDescription: {
      gujarati:
        'મીટિંગમાં દરેક વખતે "I think..." કહેવાને બદલે "From my perspective...", "I’d suggest...", અથવા "In my view..." વાપરવાથી તમારી વાત વધુ અસરકારક અને સ્માર્ટ બને છે.',
      hindi:
        'मीटिंग में हर बार "I think..." बोलने के बजाय "From my perspective..." या "I’d suggest..." का उपयोग करने से आपकी बात ज़्यादा प्रोफेशनल लगती है।',
      english:
        'Move beyond "I think" by using diplomatic workplace openers like "From my perspective", "I’d suggest", and "To be honest".',
    },
    examples: [
      {
        english: 'From my perspective, testing with five users first makes sense.',
        gujarati: 'મારા દૃષ્ટિકોણથી, પહેલા પાંચ યુઝર્સ સાથે ટેસ્ટિંગ કરવું યોગ્ય રહેશે.',
        hindi: 'मेरे नज़रिए से, पहले पाँच यूज़र्स के साथ टेस्टिंग करना सही रहेगा।',
        highlight: 'From my perspective',
      },
      {
        english: 'I’d suggest automating the weekly report to save time.',
        gujarati: 'સમય બચાવવા માટે હું વીકલી રિપોર્ટ ઓટોમેટ કરવાનું સૂચન કરીશ.',
        hindi: 'समय बचाने के लिए मैं वीकली रिपोर्ट को ऑटोमेट करने का सुझाव दूँगा।',
        highlight: 'I’d suggest automating',
      },
      {
        english: 'I see your point, however we should check the budget first.',
        gujarati: 'હું તમારી વાત સમજું છું, જોકે આપણે પહેલા બજેટ ચેક કરવું જોઈએ.',
        hindi: 'मैं आपकी बात समझता हूँ, हालाँकि हमें पहले बजट देखना चाहिए।',
        highlight: 'I see your point',
      },
    ],
    jumble: {
      prompt: {
        gujarati: 'મારા મતે આપણે શુક્રવાર સુધી રાહ જોવી જોઈએ.',
        hindi: 'मेरी राय में हमें शुक्रवार तक इंतज़ार करना चाहिए।',
        english: 'Share a polite suggestion about waiting until Friday.',
      },
      targetSentence: 'In my view we should wait until Friday',
      hint: 'Start with "In my view..."',
    },
    translations: [
      {
        prompt: {
          gujarati: 'સમય બચાવવા માટે હું નવી એપ વાપરવાનું સૂચન કરીશ.',
          hindi: 'समय बचाने के लिए मैं नया ऐप इस्तेमाल करने का सुझाव दूँगा।',
          english: 'Suggest using the new app to save time using "I’d suggest...".',
        },
        expectedMeaning: 'I’d suggest using the new app to save time.',
        sampleAnswer: 'I would suggest using the new app to save time.',
      },
      {
        prompt: {
          gujarati: 'હું તમારી વાત સમજું છું, પણ આ ડેડલાઇન ઘણી નજીક છે.',
          hindi: 'मैं आपकी बात समझता हूँ, लेकिन यह डेडलाइन बहुत करीब है।',
          english: 'Agree politely first, then mention the tight deadline.',
        },
        expectedMeaning: 'I see your point, but this deadline is quite tight.',
        sampleAnswer: 'I see your point, however this deadline is very close.',
      },
    ],
    speakingPrompt: {
      topic: 'Team Strategy Discussion',
      question: 'Your team is deciding whether to launch a feature this week or delay it for more testing. Give your opinion.',
      gujaratiHint: 'મીટિંગમાં તમારો અભિપ્રાય આપો કે ફીચર આ અઠવાડિયે લોન્ચ કરવું કે થોડું વધુ ટેસ્ટિંગ કરવું.',
      hindiHint: 'मीटिंग में अपनी राय दें कि फ़ीचर इस हफ़्ते लॉन्च करें या थोड़ी और टेस्टिंग करें।',
      targetWords: ['perspective', 'suggest', 'however', 'deadline'],
    },
  },
];

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'job-interview',
    title: 'Job Interview Practice',
    badge: 'Career',
    level: 'Intermediate',
    tutorRole: 'Friendly HR & Hiring Manager',
    userRole: 'Job Candidate',
    goal: 'Introduce yourself clearly, explain your strengths, and answer follow-up questions without hesitation.',
    openingLine:
      'Hi! Welcome to the interview. I’m your Eye Connect hiring manager. To get started, could you tell me a little bit about yourself and what excites you about this role?',
    gujaratiTip: 'તમારો પરિચય આપો: નામ, અનુભવ/ભણતર, મુખ્ય સ્કિલ અને આ નોકરી કેમ ગમે છે.',
    hindiTip: 'अपना परिचय दें: नाम, अनुभव/पढ़ाई, मुख्य स्किल और यह रोल क्यों पसंद है।',
    keyPhrases: [
      'Currently, I am working as...',
      'My core strength is...',
      'I’m looking forward to growing in...',
    ],
  },
  {
    id: 'office-standup',
    title: 'Morning Office Standup',
    badge: 'Workplace',
    level: 'Workplace Pro',
    tutorRole: 'Engineering / Project Lead',
    userRole: 'Team Member',
    goal: 'Give a crisp update: what you finished yesterday, what you are doing today, and any blockers.',
    openingLine:
      'Good morning! Let’s kick off our quick standup. How did things go yesterday, and what’s on your plate for today?',
    gujaratiTip: 'ત્રણ વસ્તુ કહો: ગઈકાલે શું કર્યું, આજે શું કરશો, અને કોઈ અડચણ છે કે નહીં.',
    hindiTip: 'तीन बातें बताएं: कल क्या किया, आज क्या करेंगे, और कोई रुकावट है या नहीं।',
    keyPhrases: [
      'Yesterday, I wrapped up...',
      'Today, I’m focusing on...',
      'I’m currently blocked on...',
    ],
  },
  {
    id: 'cafe-ordering',
    title: 'Ordering at a Cafe',
    badge: 'Daily Life',
    level: 'Beginner',
    tutorRole: 'Warm Cafe Barista',
    userRole: 'Customer',
    goal: 'Order food and drinks politely, ask about options, and customize your order.',
    openingLine:
      'Hello there! Welcome to Eye Connect Cafe. What can I get started for you today?',
    gujaratiTip: '"I’d like..." અથવા "Could I have..." વાપરીને કોફી/નાસ્તો ઓર્ડર કરો.',
    hindiTip: '"I’d like..." या "Could I have..." का इस्तेमाल करके ऑर्डर करें।',
    keyPhrases: [
      'Could I have a medium...',
      'Can I get that with less sugar?',
      'How much is the total?',
    ],
  },
  {
    id: 'client-call',
    title: 'Handling a Client Call',
    badge: 'Business',
    level: 'Workplace Pro',
    tutorRole: 'International Client',
    userRole: 'Account / Project Coordinator',
    goal: 'Reassure a client about a schedule change politely and propose a clear next step.',
    openingLine:
      'Hi, thanks for hopping on this call. I noticed the delivery date shifted by two days—can you walk me through what’s happening?',
    gujaratiTip: 'પહેલા શાંતિથી કારણ સમજાવો, ખાતરી આપો અને નવી તારીખ કન્ફર્મ કરો.',
    hindiTip: 'पहले शांति से कारण समझाएं, भरोसा दिलाएं और अगली तारीख कन्फर्म करें।',
    keyPhrases: [
      'I completely understand your concern.',
      'To ensure the highest quality...',
      'We’ll share an updated version by...',
    ],
  },
  {
    id: 'airport-travel',
    title: 'Airport Check-in & Travel',
    badge: 'Travel',
    level: 'Beginner',
    tutorRole: 'Airline Check-in Agent',
    userRole: 'Passenger',
    goal: 'Check in your luggage, ask for a window seat, and confirm your boarding gate.',
    openingLine:
      'Good afternoon! May I see your passport and booking reference? Are you checking in any bags today?',
    gujaratiTip: 'બેગ, વિન્ડો સીટ અને બોર્ડિંગ ગેટ વિશે સ્પષ્ટ અને સરળ વાક્યોમાં પૂછો.',
    hindiTip: 'बैग, विंडो सीट और बोर्डिंग गेट के बारे में आसान वाक्यों में पूछें।',
    keyPhrases: [
      'Here is my passport.',
      'Is a window seat available?',
      'Which gate does my flight leave from?',
    ],
  },
  {
    id: 'small-talk',
    title: 'Friendly Small Talk',
    badge: 'Fluency',
    level: 'Intermediate',
    tutorRole: 'Friendly Neighbor / Coworker',
    userRole: 'Yourself',
    goal: 'Keep a casual 3-4 turn conversation flowing naturally using follow-up questions.',
    openingLine:
      'Hey! Long time no see. How have you been lately? Anything exciting happening this week?',
    gujaratiTip: 'જવાબ આપ્યા પછી સામે પણ એક નાનો પ્રશ્ન પૂછો (જેમ કે "What about you?").',
    hindiTip: 'जवाब देने के बाद सामने से भी एक छोटा सवाल पूछें (जैसे "What about you?").',
    keyPhrases: [
      'I’ve been keeping busy with...',
      'Actually, I recently started...',
      'How about you?',
    ],
  },
];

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

export const STIMULER_PROMPTS: StimulerPrompt[] = [
  {
    id: 'stim-60s-skill',
    category: '60s Impromptu',
    title: 'A Skill You Want to Master',
    prompt: 'Describe a practical skill you want to learn or improve this year, and explain how it will help your career or daily life.',
    cuePoints: [
      'What the skill is',
      'Why you chose it now',
      'How you plan to practice it',
      'How it will change your future',
    ],
    targetSeconds: 60,
    gujaratiHint: 'તમે કઈ સ્કિલ શીખવા માંગો છો, કેમ જરૂરી છે અને રોજ કેવી રીતે પ્રેક્ટિસ કરશો તે 60 સેકન્ડ બોલો.',
    hindiHint: 'आप कौन सी स्किल सीखना चाहते हैं, क्यों ज़रूरी है और कैसे अभ्यास करेंगे, 60 सेकंड में बोलें।',
  },
  {
    id: 'stim-60s-city',
    category: '60s Impromptu',
    title: 'Your Favorite Place in Your City',
    prompt: 'Talk about a place in your hometown or city that you love visiting, and describe what makes it special.',
    cuePoints: [
      'Where it is located',
      'Who you usually go with',
      'What you see or do there',
      'Why you recommend it to visitors',
    ],
    targetSeconds: 60,
    gujaratiHint: 'તમારા શહેરની કોઈ ગમતી જગ્યા, ત્યાંનો માહોલ અને તમે ત્યાં શું કરો છો તે વર્ણવો.',
    hindiHint: 'अपने शहर की किसी पसंदीदा जगह, वहाँ के माहौल और अनुभव के बारे में बोलें।',
  },
  {
    id: 'stim-ielts-p1',
    category: 'IELTS Part 1',
    title: 'Work, Study & Daily Technology',
    prompt: 'Do you work or are you a student? What kind of technology or apps do you rely on most in your daily routine, and why?',
    cuePoints: [
      'Your current role or field of study',
      '1-2 tools or apps you use daily',
      'One advantage and one downside of technology',
    ],
    targetSeconds: 45,
    gujaratiHint: 'IELTS Part 1 માં સીધો અને સ્પષ્ટ જવાબ આપો (3-5 વાક્યો) સાથે એક નાનું ઉદાહરણ જોડો.',
    hindiHint: 'IELTS Part 1 में सीधा और स्पष्ट जवाब दें (3-5 वाक्य) और एक छोटा उदाहरण जोड़ें।',
  },
  {
    id: 'stim-ielts-p2',
    category: 'IELTS Part 2 Cue Card',
    title: 'A Time You Helped Someone',
    prompt: 'Describe a time when you helped someone solve a problem. You should say: who you helped, what the problem was, how you helped them, and how you felt afterward.',
    cuePoints: [
      'Who the person was',
      'What difficulty they faced',
      'What steps you took to help',
      'How both of you felt afterward',
    ],
    targetSeconds: 90,
    gujaratiHint: 'ભૂતકાળ (Past Tense) માં વાર્તાની જેમ બોલો: શરૂઆત, મદદ અને પરિણામ.',
    hindiHint: 'भूतकाल (Past Tense) में कहानी की तरह बोलें: शुरुआत, मदद और नतीजा।',
  },
  {
    id: 'stim-ielts-p3',
    category: 'IELTS Part 3',
    title: 'AI & Future of Jobs',
    prompt: 'How do you think artificial intelligence is changing the way people learn new skills and work in offices? Are there any risks?',
    cuePoints: [
      'Give a balanced opinion',
      'Mention one benefit (speed, personalization)',
      'Mention one concern (over-reliance, privacy)',
    ],
    targetSeconds: 60,
    gujaratiHint: 'તમારો મત આપીને ફાયદા અને ગેરફાયદા બંને સમજાવો ("On one hand... On the other hand...").',
    hindiHint: 'अपनी राय देकर फायदे और नुकसान दोनों समझाएं ("On one hand... On the other hand...").',
  },
  {
    id: 'stim-career-intro',
    category: 'Career & Tech',
    title: '60-Second Elevator Pitch',
    prompt: 'Introduce yourself professionally in 60 seconds: highlight your background, one project or achievement you are proud of, and what role you are aiming for next.',
    cuePoints: [
      'Your name and experience',
      'A proud achievement or project',
      'Your key strengths',
      'Your career goal',
    ],
    targetSeconds: 60,
    gujaratiHint: 'ઇન્ટરવ્યુમાં "Tell me about yourself" પૂછાય ત્યારે બોલવા માટેનો આદર્શ 60-સેકન્ડ જવાબ આપો.',
    hindiHint: 'इंटरव्यू में "Tell me about yourself" पूछे जाने पर बोलने लायक 60-सेकंड जवाब दें।',
  },
];

export interface DailyPhrase {
  phrase: string;
  meaning: Record<MotherTongue, string>;
  example: string;
}

export const DAILY_PHRASES: DailyPhrase[] = [
  {
    phrase: 'Could you walk me through that?',
    meaning: {
      gujarati: 'શું તમે મને તે વિગતવાર સમજાવી શકશો?',
      hindi: 'क्या आप मुझे यह विस्तार से समझा सकते हैं?',
      english: 'A polite way to ask someone to explain a process step by step.',
    },
    example: 'I am new to this dashboard—could you walk me through how it works?',
  },
  {
    phrase: 'That makes a lot of sense.',
    meaning: {
      gujarati: 'તમારી વાત એકદમ યોગ્ય અને સમજાય તેવી છે.',
      hindi: 'आपकी बात बिल्कुल सही और समझ में आने लायक है।',
      english: 'Used to show you clearly understand and agree with someone.',
    },
    example: 'Starting with small daily goals? Yes, that makes a lot of sense.',
  },
  {
    phrase: 'I’ll get back to you on that.',
    meaning: {
      gujarati: 'હું તે ચેક કરીને તમને ફરીથી જણાવીશ.',
      hindi: 'मैं यह देखकर आपको थोड़ी देर में बताता हूँ।',
      english: 'Polite office phrase when you need time to check before answering.',
    },
    example: 'Let me confirm the numbers with the team and I’ll get back to you on that.',
  },
  {
    phrase: 'To be honest, I’m still getting the hang of it.',
    meaning: {
      gujarati: 'સાચું કહું તો, હું હજી તે શીખી રહ્યો છું / ટેવાઈ રહ્યો છું.',
      hindi: 'सच कहूँ तो, मैं अभी इसे सीख रहा हूँ।',
      english: 'Natural way to say you are still learning how to do something.',
    },
    example: 'English speaking felt hard at first, and to be honest, I’m still getting the hang of it.',
  },
];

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

export const PRONUNCIATION_DRILLS: PronunciationDrill[] = [
  {
    id: 'pron-vw',
    focusArea: 'V vs W Clarity',
    title: 'Distinguishing V and W',
    targetSentence: 'We visited a very warm village every Wednesday.',
    phoneticGuide: 'V = top teeth touch bottom lip | W = round your lips like "oo"',
    gujaratiTip: '"V" બોલતી વખતે ઉપરના દાંત નીચેના હોઠને અડે, અને "W" બોલતી વખતે હોઠ ગોળ કરો.',
    hindiTip: '"V" बोलते समय ऊपर के दांत निचले होंठ को छुएं, और "W" के लिए होंठ गोल करें।',
    englishTip: 'Touch your top teeth lightly to your bottom lip for V; round your lips without teeth for W.',
  },
  {
    id: 'pron-ssh',
    focusArea: 'S vs SH Precision',
    title: 'Crisp S and SH Sounds',
    targetSentence: 'She sells fresh snacks near the bus station.',
    phoneticGuide: 'S = sharp hissing air | SH = softer wide tongue air',
    gujaratiTip: '"S" (સ) અને "SH" (શ) વચ્ચેનો સ્પષ્ટ તફાવત રાખો—"station" માં "st" સ્પષ્ટ બોલો.',
    hindiTip: '"S" (स) और "SH" (श) का अंतर साफ रखें—"station" को "इस्टेशन" नहीं बोलें।',
    englishTip: 'Keep S crisp and narrow, and round your lips slightly for SH.',
  },
  {
    id: 'pron-silent',
    focusArea: 'Silent Letters',
    title: 'Common Silent Letters',
    targetSentence: 'I know the Wednesday schedule for the subtle debt report.',
    phoneticGuide: 'know (no k) • Wednesday (Wenz-day) • subtle (sut-tl) • debt (det)',
    gujaratiTip: '"Wednesday" માં "d", "subtle" માં "b", અને "debt" માં "b" સાયલન્ટ રહે છે.',
    hindiTip: '"Wednesday" में "d", "subtle" में "b", और "debt" में "b" साइलेंट रहते हैं।',
    englishTip: 'Drop silent letters completely instead of sounding out every written letter.',
  },
  {
    id: 'pron-stress',
    focusArea: 'Word Stress',
    title: 'Natural Syllable Stress',
    targetSentence: 'Effective development requires comfortable communication.',
    phoneticGuide: 'de-VEL-op-ment • COMF-ter-bul • com-mu-ni-CA-tion',
    gujaratiTip: '"comfortable" ને "કમ-ફોર્ટે-બલ" ને બદલે ટૂંકાણમાં "કમ્ફ-ટ-બલ" બોલો.',
    hindiTip: '"comfortable" को 4 टुकड़ों के बजाय सहज रूप से "कम्फ-ट-बल" बोलें।',
    englishTip: 'Stress the strong syllable and keep unstressed syllables light and quick.',
  },
  {
    id: 'pron-th',
    focusArea: 'TH Sounds',
    title: 'Soft & Voiced TH',
    targetSentence: 'I think this Thursday weather is better than last month.',
    phoneticGuide: 'Tongue tip gently touches between teeth (not heavy T/D)',
    gujaratiTip: '"think" અને "this" માં જીભનો આગળનો ભાગ દાંત વચ્ચે હળવેથી રાખી હવા કાઢો.',
    hindiTip: '"think" और "this" में जीभ को दांतों के बीच हल्के से रखकर बोलें, भारी ट/द न बनाएं।',
    englishTip: 'Place the tip of your tongue gently between your teeth for smooth TH sounds.',
  },
  {
    id: 'pron-flow',
    focusArea: 'Office Flow',
    title: 'Connected Speech at Work',
    targetSentence: 'Could you send me an updated copy of the project timeline?',
    phoneticGuide: 'Link "Could-you" and "send-me-an" smoothly without pausing after every word.',
    gujaratiTip: 'દરેક શબ્દ અલગ તોડીને બોલવાને બદલે "Could you" અને "send me" સાથે પ્રવાહમાં બોલો.',
    hindiTip: 'हर शब्द पर रुकने के बजाय "Could you" और "send me" को जोड़कर प्रवाह में बोलें।',
    englishTip: 'Connect small helper words smoothly so your speech sounds relaxed and fluent.',
  },
];

export interface CommonFixDrill {
  id: string;
  avoidPhrase: string;
  naturalPhrase: string;
  category: string;
  explanation: Record<MotherTongue, string>;
  example: string;
}

export const COMMON_FIX_DRILLS: CommonFixDrill[] = [
  {
    id: 'fix-myself',
    avoidPhrase: 'Myself Rahul from Ahmedabad.',
    naturalPhrase: 'I’m Rahul, and I’m from Ahmedabad.',
    category: 'Introductions',
    explanation: {
      gujarati: 'પરિચય આપતી વખતે "Myself..." ની જગ્યાએ હંમેશા "I’m..." અથવા "My name is..." વાપરો.',
      hindi: 'परिचय देते समय "Myself..." की जगह हमेशा "I’m..." या "My name is..." बोलें।',
      english: 'Avoid starting introductions with "Myself"; use "I’m..." or "My name is...".',
    },
    example: 'Hi everyone, I’m Rahul, and I’m from Ahmedabad.',
  },
  {
    id: 'fix-having',
    avoidPhrase: 'I am having two brothers.',
    naturalPhrase: 'I have two brothers.',
    category: 'Stative Verbs',
    explanation: {
      gujarati: 'પરિવાર કે માલિકી દર્શાવવા માટે "having" ને બદલે "have" વપરાય છે.',
      hindi: 'परिवार या स्वामित्व बताने के लिए "having" के बजाय "have" का प्रयोग करें।',
      english: 'Use "have" (not "am having") for possession, family, or permanent facts.',
    },
    example: 'I have two brothers and one younger sister.',
  },
  {
    id: 'fix-discuss',
    avoidPhrase: 'Let’s discuss about this project.',
    naturalPhrase: 'Let’s discuss this project.',
    category: 'Prepositions',
    explanation: {
      gujarati: '"discuss" પછી "about" લગાડવાની જરૂર નથી—સીધું "discuss this project" બોલો.',
      hindi: '"discuss" के बाद "about" नहीं लगता—सीधा "discuss this project" बोलें।',
      english: '"Discuss" already means "talk about", so never add "about" after it.',
    },
    example: 'Let’s discuss this project on our afternoon call.',
  },
  {
    id: 'fix-revert',
    avoidPhrase: 'Please revert back as soon as possible.',
    naturalPhrase: 'Please get back to me as soon as possible.',
    category: 'Office English',
    explanation: {
      gujarati: '"revert back" ને બદલે "reply" અથવા "get back to me" વધુ સ્વાભાવિક અને પ્રોફેશનલ છે.',
      hindi: '"revert back" की जगह "reply" या "get back to me" ज़्यादा सही और प्रोफेशनल है।',
      english: 'Replace "revert back" with "reply" or "get back to me" in emails and calls.',
    },
    example: 'Could you review the draft and get back to me by 5 PM?',
  },
  {
    id: 'fix-return',
    avoidPhrase: 'He returned back from office late.',
    naturalPhrase: 'He came back from the office late.',
    category: 'Redundancy',
    explanation: {
      gujarati: '"return" માં જ "પાછા આવવું" આવી જાય છે, એટલે તેની સાથે "back" ન લાગે.',
      hindi: '"return" का मतलब ही वापस आना है, इसलिए इसके साथ "back" न लगाएं।',
      english: 'Never pair "return" with "back"—say "returned" or "came back".',
    },
    example: 'He came back from the office around 8 PM.',
  },
  {
    id: 'fix-today-morning',
    avoidPhrase: 'Today morning I woke up early.',
    naturalPhrase: 'This morning I woke up early.',
    category: 'Time Expressions',
    explanation: {
      gujarati: '"Today morning" ને બદલે "This morning", અને "Yesterday night" ને બદલે "Last night" બોલાય.',
      hindi: '"Today morning" की जगह "This morning" और "Yesterday night" की जगह "Last night" बोलें।',
      english: 'Say "this morning", "this afternoon", and "last night" instead of "today morning".',
    },
    example: 'This morning I practiced speaking English for 15 minutes.',
  },
];



