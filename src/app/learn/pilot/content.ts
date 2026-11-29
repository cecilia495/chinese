export const languages = ["zh", "en", "fr", "ru", "ar", "es"] as const;
export type Language = (typeof languages)[number];
export type Localized = readonly [string, string, string, string, string, string];

export const words = [
  { serial: 127, text: "面条儿", audio: "pilot/word-noodles", pinyin: "miàntiáor", example: 1, meaning: ["面条", "noodles", "nouilles", "лапша", "معكرونة", "fideos"] },
  { serial: 125, text: "米饭", audio: "pilot/word-rice", pinyin: "mǐfàn", example: 4, meaning: ["煮熟的米", "cooked rice", "riz cuit", "варёный рис", "أرز مطبوخ", "arroz cocido"] },
  { serial: 17, text: "茶", audio: "pilot/word-tea", pinyin: "chá", example: 3, meaning: ["茶水", "tea", "thé", "чай", "شاي", "té"] },
] satisfies { serial: number; text: string; pinyin: string; audio: string; example: number; meaning: Localized }[];

export const lines = [
  { text: "你好！你想吃什么？", pinyin: "Nǐ hǎo! Nǐ xiǎng chī shénme?", audio: "pilot/line-1", translation: ["你好！你想吃什么？", "Hello! What would you like to eat?", "Bonjour ! Qu’aimeriez-vous manger ?", "Здравствуйте! Что вы хотите съесть?", "مرحبًا! ماذا تود أن تأكل؟", "¡Hola! ¿Qué te gustaría comer?"] },
  { text: "我想吃面条儿。", pinyin: "Wǒ xiǎng chī miàntiáor.", audio: "pilot/line-2", translation: ["我想吃面条儿。", "I’d like noodles.", "Je voudrais des nouilles.", "Я хочу лапшу.", "أود تناول المعكرونة.", "Me gustaría comer fideos."] },
  { text: "你想喝什么？", pinyin: "Nǐ xiǎng hē shénme?", audio: "pilot/line-3", translation: ["你想喝什么？", "What would you like to drink?", "Qu’aimeriez-vous boire ?", "Что вы хотите выпить?", "ماذا تود أن تشرب؟", "¿Qué te gustaría beber?"] },
  { text: "我想喝茶。谢谢！", pinyin: "Wǒ xiǎng hē chá. Xièxie!", audio: "pilot/line-4", translation: ["我想喝茶。谢谢！", "I’d like tea. Thank you!", "Je voudrais du thé. Merci !", "Я хочу чай. Спасибо!", "أود شرب الشاي. شكرًا!", "Me gustaría beber té. ¡Gracias!"] },
  { text: "我要米饭。", pinyin: "Wǒ yào mǐfàn.", audio: "1/rice", translation: ["我要米饭。", "I’d like rice.", "Je voudrais du riz.", "Я хочу рис.", "أود تناول الأرز.", "Me gustaría comer arroz."] },
  { text: "我想喝茶。", pinyin: "Wǒ xiǎng hē chá.", audio: "1/drink", translation: ["我想喝茶。", "I’d like tea.", "Je voudrais du thé.", "Я хочу чай.", "أود شرب الشاي.", "Me gustaría beber té."] },
] satisfies { text: string; pinyin: string; audio: string; translation: Localized }[];

export const phrases = [
  { text: "吃面条儿", audio: "pilot/phrase-noodles", pinyin: "chī miàntiáor", example: 1, translation: ["吃面条", "eat noodles", "manger des nouilles", "есть лапшу", "يأكل المعكرونة", "comer fideos"] },
  { text: "要米饭", audio: "pilot/phrase-rice", pinyin: "yào mǐfàn", example: 4, translation: ["点米饭", "ask for rice", "demander du riz", "попросить рис", "يطلب الأرز", "pedir arroz"] },
  { text: "喝茶", audio: "pilot/phrase-tea", pinyin: "hē chá", example: 5, translation: ["喝茶", "drink tea", "boire du thé", "пить чай", "يشرب الشاي", "beber té"] },
] satisfies { text: string; pinyin: string; audio: string; example: number; translation: Localized }[];

export const copy = {
  title: ["点主食和茶", "Ordering food and tea", "Commander un plat et du thé", "Заказываем еду и чай", "طلب الطعام والشاي", "Pedir comida y té"],
  draft: ["示范课 · 待审", "Pilot lesson · Pending review", "Leçon pilote · À relire", "Пробный урок · На проверке", "درس تجريبي · قيد المراجعة", "Lección piloto · Pendiente de revisión"],
  languageError: ["无法保存语言，请重试。", "Could not save your language. Try again.", "Impossible d’enregistrer la langue. Réessayez.", "Не удалось сохранить язык. Повторите попытку.", "تعذّر حفظ اللغة. حاول مجددًا.", "No se pudo guardar el idioma. Inténtalo de nuevo."],
  language: ["辅助语言", "Support language", "Langue d’aide", "Язык подсказок", "اللغة المساعدة", "Idioma de apoyo"],
  pinyin: ["显示拼音", "Show pinyin", "Afficher le pinyin", "Показывать пиньинь", "عرض البينيين", "Mostrar pinyin"],
  translation: ["显示译文", "Show translation", "Afficher la traduction", "Показывать перевод", "عرض الترجمة", "Mostrar traducción"],
  words: ["词库", "Vocabulary", "Vocabulaire", "Словарь", "المفردات", "Vocabulario"],
  phrases: ["搭配", "Word combinations", "Associations de mots", "Сочетания слов", "التراكيب", "Combinaciones"],
  text: ["课文", "Dialogue", "Dialogue", "Диалог", "الحوار", "Diálogo"],
  flipBack: ["翻回词卡", "Flip back", "Retourner la carte", "Перевернуть обратно", "اقلب البطاقة مجددًا", "Voltear de nuevo"],
  wordAudioPending: ["独立词音待补", "Word audio pending", "Audio du mot à venir", "Аудио слова готовится", "صوت الكلمة قيد الإعداد", "Audio de la palabra pendiente"],
  speed: ["语速", "Speed", "Vitesse", "Скорость", "السرعة", "Velocidad"],
  hold: ["暂停", "Pause", "Pause", "Пауза", "إيقاف مؤقت", "Pausar"],
  paused: ["已暂停", "Paused", "En pause", "На паузе", "متوقف مؤقتًا", "En pausa"],
  resumeAudio: ["继续播放", "Resume playback", "Reprendre", "Продолжить", "استئناف التشغيل", "Reanudar"],
  pause: ["停止播放", "Stop playback", "Arrêter la lecture", "Остановить воспроизведение", "أوقف التشغيل", "Detener audio"],
  review: ["复现", "Review", "Révision", "Повторение", "مراجعة", "Repaso"],
  chat: ["AI 对话", "AI conversation", "Dialogue avec l’IA", "Диалог с ИИ", "حوار مع الذكاء الاصطناعي", "Conversación con IA"],
  play: ["播放", "Play", "Écouter", "Прослушать", "استماع", "Escuchar"],
  example: ["听例句", "Listen to the example", "Écouter l’exemple", "Слушать пример", "استمع إلى المثال", "Escuchar el ejemplo"],
  loading: ["加载音频…", "Loading audio…", "Chargement de l’audio…", "Загрузка аудио…", "جارٍ تحميل الصوت…", "Cargando audio…"],
  playing: ["正在播放", "Playing", "Lecture en cours", "Воспроизведение", "جارٍ التشغيل", "Reproduciendo"],
  error: ["音频无法播放，请重试。", "Audio could not play. Try again.", "Lecture impossible. Réessayez.", "Аудио не воспроизводится. Повторите попытку.", "تعذّر تشغيل الصوت. حاول مرة أخرى.", "No se pudo reproducir el audio. Inténtalo de nuevo."],
  transcribe: ["识别录音", "Transcribe recording", "Transcrire", "Распознать запись", "حوّل التسجيل إلى نص", "Transcribir grabación"],
  recognitionUnavailable: ["识别不可用，请登录或回听录音。", "Transcription unavailable. Sign in or listen to your recording.", "Transcription indisponible. Connectez-vous ou réécoutez.", "Распознавание недоступно. Войдите или прослушайте запись.", "التعرّف غير متاح. سجّل الدخول أو استمع إلى تسجيلك.", "Transcripción no disponible. Inicia sesión o escucha tu grabación."],
  transcript: ["识别文字", "Recognized text", "Texte reconnu", "Распознанный текст", "النص المتعرّف عليه", "Texto reconocido"],
  record: ["可选跟读", "Optional shadowing", "Répétition facultative", "Повторение по желанию", "ترديد اختياري", "Repetición opcional"],
  recognitionPrivacy: ["录音可在本页回听。点击识别才会发送音频。", "Play back your recording here. Audio is sent only when you request transcription.", "Réécoutez ici. L’audio est envoyé seulement si vous demandez la transcription.", "Запись можно прослушать здесь. Аудио отправляется только при запросе распознавания.", "يمكنك إعادة الاستماع هنا. يُرسل الصوت فقط عند طلب تحويله إلى نص.", "Escucha aquí tu grabación. El audio se envía solo al pedir la transcripción."],
  note: ["录音仅用于本页回听。", "The recording is used only for playback on this page.", "L’enregistrement sert uniquement à la réécoute sur cette page.", "Запись доступна для прослушивания на этой странице.", "يُستخدم التسجيل للاستماع إليه في هذه الصفحة فقط.", "La grabación se usa solo para escucharla en esta página."],
  start: ["开始录音", "Start recording", "Enregistrer", "Начать запись", "ابدأ التسجيل", "Iniciar grabación"],
  stop: ["停止录音", "Stop recording", "Arrêter", "Остановить запись", "أوقف التسجيل", "Detener grabación"],
  request: ["正在请求麦克风…", "Requesting microphone…", "Accès au micro…", "Запрос доступа к микрофону…", "جارٍ طلب إذن الميكروفون…", "Solicitando acceso al micrófono…"],
  active: ["正在录音", "Recording", "Enregistrement", "Идёт запись", "جارٍ التسجيل", "Grabando"],
  micError: ["录音不可用，请检查麦克风权限。", "Recording is unavailable. Check microphone permissions.", "Enregistrement indisponible. Vérifiez l’accès au micro.", "Запись недоступна. Проверьте доступ к микрофону.", "التسجيل غير متاح. تحقّق من إذن الميكروفون.", "Grabación no disponible. Revisa los permisos del micrófono."],
  replay: ["回听录音", "Play back your recording", "Réécouter votre enregistrement", "Прослушать свою запись", "استمع إلى تسجيلك", "Escuchar tu grabación"],
  grammar: ["「想＋动词」表示希望做某事。", "想 followed by a verb expresses what you’d like to do.", "想 suivi d’un verbe indique ce que l’on aimerait faire.", "想 перед глаголом выражает желание что-либо сделать.", "تأتي 想 قبل الفعل للتعبير عمّا تودّ فعله.", "想 delante de un verbo expresa lo que te gustaría hacer."],
} satisfies Record<string, Localized>;

const translations = (values: Localized) =>
  Object.fromEntries(languages.map((language, index) => [language, values[index]]));

export const draftLesson = {
  id: "L1-food-pilot",
  topic_id: "L1-food",
  level: 1,
  title_zh: copy.title[0],
  status: "draft",
  word_bank: words.map(({ serial }) => ({ word_id: serial, role: "new" })),
  collocations: phrases.map((phrase, index) => ({
    text_zh: phrase.text,
    pinyin: phrase.pinyin,
    word_ids: [words[index].serial],
    translations: translations(phrase.translation),
    examples: [{ zh: lines[phrase.example].text }],
  })),
  text: {
    title_zh: copy.title[0],
    format: "dialogue",
    segments: lines.slice(0, 4).map((line, index) => ({
      zh: line.text,
      speaker: index % 2 === 0 ? "server" : "customer",
      pinyin: line.pinyin,
      translations: translations(line.translation),
      audio_url: `/audio/dining/${line.audio}.mp3`,
    })),
  },
  source_refs: ["HSK 3.0 官方词库", "现有 HSK 1 餐厅课程及 D/E 录音"],
  qa: {
    official_word_ids_checked: true,
    full_text_reviewed: false,
    grammar_reviewed: false,
    translations_reviewed: false,
    publishable: false,
  },
} as const;
