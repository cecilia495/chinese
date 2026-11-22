const en = {
  home: "Home",
  skip: "Skip to content",
  personal: "Personal learning",
  vocabulary: "My Vocabulary",
  progress: "My Progress",
  settings: "Settings",
  language: "Interface language",
  level: "Current HSK level",
  save: "Save preferences",
  back: "Back to home",
  headline: "Make Chinese part of your day.",
  intro: "Build confidence in Mandarin, one real conversation at a time.",
  demo: "Demo preview",
  sampleNotice: "Illustrative level grouping. These examples are pending syllabus review.",
  unavailable: "This level has no reviewed sample content available yet.",
  upcoming: "This feature is planned for a later phase.",
  preferences: "Preferences are saved in this browser.",
  footer: "Speak Chinese with AI",
  modes: {
    learn: { title: "Learn Step by Step", description: "Go from new words to your first conversation.", action: "Start learning" },
    topics: { title: "Practice by Topic", description: "Rehearse the conversations you’ll have in real life.", action: "Explore topics" },
    talk: { title: "Talk Freely with AI", description: "Bring any topic and speak at your own pace.", action: "Start talking" },
  },
  talkPreview: "Free conversation and phone-style practice will use your current HSK level.",
  learnPreview: ["Learn words with pictures", "Listen to a dialogue", "Listen and repeat", "Use it in a short scenario"],
  topicPreview: "Scenario preview",
};

type Dictionary = {
  [K in keyof typeof en]: (typeof en)[K];
};

const zh: Dictionary = {
  home: "首页",
  skip: "跳到主内容",
  personal: "个人学习",
  vocabulary: "我的生词",
  progress: "学习进度",
  settings: "设置",
  language: "界面语言",
  level: "当前 HSK 等级",
  save: "保存设置",
  back: "返回首页",
  headline: "让中文走进你的日常。",
  intro: "从真实生活中的每一次对话开始，自信地说普通话。",
  demo: "示例预览",
  sampleNotice: "等级分组用于界面演示，示例有待按大纲审核。",
  unavailable: "当前等级暂无已审核的示例内容。",
  upcoming: "此功能将在后续阶段开放。",
  preferences: "设置保存在当前浏览器中。",
  footer: "Speak Chinese with AI",
  modes: {
    learn: { title: "逐步学习", description: "从认识新词到开口完成一段对话。", action: "开始学习" },
    topics: { title: "话题对话", description: "练习生活里真正会遇到的对话。", action: "浏览话题" },
    talk: { title: "自由交流", description: "话题由你选，按自己的节奏开口。", action: "开始交流" },
  },
  talkPreview: "自由语音与电话式练习将使用当前 HSK 等级。",
  learnPreview: ["看图学词", "听懂对话", "开口跟读", "小情景应用"],
  topicPreview: "情景预览",
};

export const dictionaries = { en, zh };
export type Locale = keyof typeof dictionaries;
