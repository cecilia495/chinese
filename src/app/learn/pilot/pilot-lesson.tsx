"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MessageCircle, Mic, Pause, Play, Settings, Square, Volume2 } from "lucide-react";
import { saveSupportLanguage } from "../../actions";
import { LessonRecorder } from "../lesson-audio";
import { copy, languages, lines as hsk1Lines, phrases as hsk1Phrases, words as hsk1Words, type Language, type Localized } from "./content";
import { hsk2 } from "./hsk2";
import { hsk3 } from "./hsk3";
import { Hsk2Conversation } from "./hsk2-conversation";
import { WordCard } from "./word-card";
import styles from "./pilot.module.css";

const languageNames = ["中文", "English", "Français", "Русский", "العربية", "Español"];

export type LessonView = {
  title: Localized;
  grammar: Localized;
  dialogue?: string;
  passageLength?: number;
  words: readonly { serial: number; text: string; pinyin: string; audio?: string; example: number; meaning: Localized; review?: boolean }[];
  phrases: readonly { text: string; pinyin: string; audio?: string; example: number; translation: Localized }[];
  lines: readonly { text: string; pinyin: string; audio: string; translation: Localized }[];
};

const hsk1 = { title: copy.title, grammar: copy.grammar, dialogue: "1/dialogue", lines: hsk1Lines,
  phrases: hsk1Phrases, words: hsk1Words.map((word) => ({ ...word, review: false })) };

export function PilotLesson({ level = 1, supportLanguage, saveToAccount = false, startConversation = false, published = false, conversation, course }: {
  level?: number; course?: LessonView; supportLanguage?: Language | null; saveToAccount?: boolean; startConversation?: boolean; published?: boolean; conversation?: ReactNode;
}) {
  const lesson: LessonView = course ?? (level === 3 ? hsk3 : level === 2 ? hsk2 : hsk1);
  const { lines, phrases, words } = lesson;
  const [tab, setTab] = useState<"words" | "phrases" | "text">("words");
  const [shadowing, setShadowing] = useState(false);
  const [speaking, setSpeaking] = useState(startConversation);
  const [target, setTarget] = useState<string>();
  const [recording, setRecording] = useState<Blob>();
  const [recognized, setRecognized] = useState("");
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionError, setRecognitionError] = useState(false);
  const recognitionRequest = useRef<AbortController | null>(null);
  const [language, setLanguage] = useState<Language>(supportLanguage ?? "zh");
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [languageError, setLanguageError] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused" | "error">("idle");
  const [speed, setSpeed] = useState(1);
  const player = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
  const objectUrl = useRef<string | null>(null);
  const t = (values: Localized) => values[languages.indexOf(language)];

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem("hsk-pilot-language");
        const preferred = languages.find((option) => option === saved);
        if (!saveToAccount && preferred) setLanguage(preferred);
      } catch {
        // The lesson still works with storage disabled.
      }
    });
    return () => {
      request.current++;
      recognitionRequest.current?.abort();
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, [saveToAccount]);

  function releaseAudio() {
    player.current?.pause();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  async function play(clip: string, choice?: number) {
    const audio = player.current;
    if (!audio) return;
    const version = ++request.current;
    releaseAudio();
    setStatus("loading");
    try {
      if (choice === undefined) {
        audio.src = clip.startsWith("/audio/") ? clip : `/audio/dining/${clip}.mp3`;
      } else {
        const response = await fetch("/api/learn/hsk2", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25_000),
          body: JSON.stringify({ action: "speak", choice }),
        });
        if (!response.ok) throw new Error();
        const sound = await response.blob();
        if (version !== request.current) return;
        objectUrl.current = URL.createObjectURL(sound);
        audio.src = objectUrl.current;
      }
      audio.playbackRate = speed;
      await audio.play();
      if (version === request.current && !audio.paused) setStatus("playing");
    } catch {
      if (version === request.current) setStatus("error");
    }
  }

  function stopPlayback() {
    request.current += 1;
    releaseAudio();
    setStatus("idle");
  }

  async function resumePlayback() {
    try {
      if (!player.current) return;
      player.current.playbackRate = speed;
      await player.current.play();
      setStatus("playing");
    } catch {
      setStatus("error");
    }
  }

  function resetRecognition() {
    recognitionRequest.current?.abort();
    recognitionRequest.current = null;
    setRecognizing(false);
    setRecognitionError(false);
    setRecognized("");
    setRecording(undefined);
  }

  async function transcribe() {
    if (!recording || recognitionRequest.current) return;
    const controller = new AbortController();
    recognitionRequest.current = controller;
    setRecognizing(true);
    setRecognitionError(false);
    setRecognized("");
    try {
      const form = new FormData();
      form.set("audio", recording);
      const response = await fetch("/api/learn/hsk1", {
        method: "POST", body: form, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25_000)]),
      });
      if (!response.ok) throw new Error();
      const { text } = await response.json() as { text: string };
      if (!controller.signal.aborted) setRecognized(text);
    } catch {
      if (!controller.signal.aborted) setRecognitionError(true);
    } finally {
      if (recognitionRequest.current === controller) {
        recognitionRequest.current = null;
        setRecognizing(false);
      }
    }
  }

  function playback(clip: string, title: string, chinese = false) {
    return (
      <button className="lesson-secondary" type="button" onClick={() => { if (chinese) setTarget(title); void play(clip); }}>
        <Volume2 size={16} aria-hidden="true" />
        <span lang={chinese ? "zh-Hans" : language} dir={chinese ? "ltr" : undefined}>{title}</span>
      </button>
    );
  }

  return (
    <article onPlay={(event) => {
      if (!(event.target instanceof HTMLAudioElement)) return;
      if (event.target !== player.current && player.current && !player.current.paused) {
        player.current.pause();
        setStatus("paused");
      }
      for (const other of event.currentTarget.querySelectorAll("audio")) {
        if (other !== event.target && !other.paused) other.pause();
      }
    }} className={styles.lesson} lang={language === "zh" ? "zh-Hans" : language} dir={language === "ar" ? "rtl" : "ltr"}>
      <p className="status">HSK {level}{!published && <> · {t(copy.draft)}</>}</p>
      <h1>{t(lesson.title)}</h1>
      <details className={styles.settings}>
        <summary><Settings size={18} aria-hidden="true" /><span className={styles.hiddenLabel}>{t(copy.language)}</span></summary>
        <div className={styles.options}>
        <label>{t(copy.language)}
          <select value={language} disabled={savingLanguage} onChange={async (event) => {
            const option = languages.find((value) => value === event.target.value);
            if (!option) return;
            setLanguageError(false);
            if (saveToAccount) {
              setSavingLanguage(true);
              try {
                if (!await saveSupportLanguage(option)) throw new Error();
              } catch {
                setLanguageError(true);
                return;
              } finally {
                setSavingLanguage(false);
              }
            } else {
              try { localStorage.setItem("hsk-pilot-language", option); } catch { /* Optional. */ }
            }
            setLanguage(option);
          }}>
            {languages.map((value, index) => <option key={value} value={value} lang={value}>{languageNames[index]}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={showPinyin} onChange={(event) => setShowPinyin(event.target.checked)} />{t(copy.pinyin)}</label>
        <label><input type="checkbox" checked={showTranslation} onChange={(event) => setShowTranslation(event.target.checked)} />{t(copy.translation)}</label>
        </div>
        {languageError && <p role="alert">{t(copy.languageError)}</p>}
      </details>
      <nav className={styles.tabs} aria-label={t(copy.title)}>
        {(["words", "phrases", "text"] as const).map((key) => <button type="button" key={key}
          className="lesson-secondary" aria-pressed={tab === key} onClick={() => setTab(key)}>{t(copy[key])}</button>)}
      </nav>
      <audio ref={player} onEnded={() => setStatus("idle")} onError={() => setStatus("error")} />
      <div className={styles.status}>
        <span role="status">{status !== "idle" && t(copy[status])}</span>
        {status === "playing" && <button type="button" className="lesson-secondary" aria-label={t(copy.hold)}
          onClick={() => { player.current?.pause(); setStatus("paused"); }}><Pause size={14} aria-hidden="true" /></button>}
        {status === "paused" && <button type="button" className="lesson-secondary" aria-label={t(copy.resumeAudio)}
          onClick={() => void resumePlayback()}><Play size={14} aria-hidden="true" /></button>}
        {(status === "loading" || status === "playing" || status === "paused") && <button type="button" className="lesson-secondary" onClick={stopPlayback} aria-label={t(copy.pause)}><Square size={14} aria-hidden="true" /></button>}
      </div>

      {tab === "words" && <section className="panel">
        <h2>{t(copy.words)}</h2>
        <ul className={`${styles.items} ${styles.wordGrid}`}>
          {words.map((word) => (
            <WordCard key={word.serial} word={word.text} flip={t(copy.flipBack)}>
              {word.audio ? playback(word.audio, word.text, true) : <small>{t(copy.wordAudioPending)}</small>}
              {word.review && <small>{t(copy.review)}</small>}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{word.pinyin}</p>}
              {showTranslation && <p>{t(word.meaning)}</p>}
              {phrases.filter((phrase) => phrase.text.includes(word.text)).map((phrase) => (
                <div key={phrase.text}>{phrase.audio ? playback(phrase.audio, phrase.text, true) : <strong lang="zh-Hans" dir="ltr">{phrase.text}</strong>}
                  {showTranslation && language !== "zh" && <p>{t(phrase.translation)}</p>}
                </div>
              ))}
              <small>{t(copy.example)}</small>
              {playback(lines[word.example].audio, lines[word.example].text, true)}
              {showTranslation && language !== "zh" && <p>{t(lines[word.example].translation)}</p>}
            </WordCard>
          ))}
        </ul>
      </section>}
      {tab === "phrases" && <section className="panel">
        <h2>{t(copy.phrases)}</h2>
        {showTranslation && <p>{t(lesson.grammar)}</p>}
        <ul className={styles.items}>
          {phrases.map((phrase) => (
            <li key={phrase.text}>
              {phrase.audio ? playback(phrase.audio, phrase.text, true) : <strong lang="zh-Hans" dir="ltr">{phrase.text}</strong>}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{phrase.pinyin}</p>}
              {showTranslation && <p>{t(phrase.translation)}</p>}
              {playback(lines[phrase.example].audio, lines[phrase.example].text, true)}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{lines[phrase.example].pinyin}</p>}
              {showTranslation && language !== "zh" && <p>{t(lines[phrase.example].translation)}</p>}
            </li>
          ))}
        </ul>
      </section>}
      {tab === "text" && <section className="panel">
        <h2>{t(copy.text)}</h2>
        <div className={styles.options}>
          {lesson.dialogue && playback(lesson.dialogue, t(copy.play))}
          <label>{t(copy.speed)}
            <select value={speed} onChange={(event) => {
              const value = Number(event.target.value);
              setSpeed(value);
              if (player.current) player.current.playbackRate = value;
            }}>
              <option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option>
            </select>
          </label>
        </div>
        <ul className={styles.items}>
          {lines.slice(0, lesson.passageLength ?? 4).map((line) => (
            <li key={line.text}>
              {playback(line.audio, line.text, true)}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{line.pinyin}</p>}
              {showTranslation && language !== "zh" && <p>{t(line.translation)}</p>}
            </li>
          ))}
        </ul>
      </section>}
      <div className="lesson-actions">
        <button className="lesson-secondary" type="button" aria-expanded={shadowing} onClick={() => { resetRecognition(); setShadowing(!shadowing); }}>
          <Mic size={17} aria-hidden="true" />{t(copy.record)}
        </button>
        {(conversation || (!course && level === 2)) && <button className="lesson-secondary" type="button" aria-expanded={speaking} onClick={() => setSpeaking(!speaking)}>
          <MessageCircle size={17} aria-hidden="true" />{t(copy.chat)}
        </button>}
      </div>
      {shadowing && <section className="panel">
        {target && <p lang="zh-Hans" dir="ltr">{target}</p>}
        <LessonRecorder onRecordingStart={() => { stopPlayback(); resetRecognition(); }}
          onRecorded={setRecording}
          extraAction={recording && <button type="button" className="lesson-secondary"
            disabled={recognizing} onClick={() => void transcribe()}>{recognizing ? "…" : t(copy.transcribe)}</button>}
          t={{
          recordingPrivacy: t(copy.recognitionPrivacy), recorderUnavailable: t(copy.micError), recordError: t(copy.micError),
          record: t(copy.start), stop: t(copy.stop), requesting: t(copy.request), recording: t(copy.active), playback: t(copy.replay),
        }} />
        {recognitionError && <p role="alert">{t(copy.recognitionUnavailable)}</p>}
        {recognized && <p role="status">{t(copy.transcript)} <bdi lang="zh-Hans" dir="ltr">{recognized}</bdi></p>}
      </section>}
      {speaking && (conversation ?? (!course && level === 2 && <Hsk2Conversation language={language} showTranslation={showTranslation} onHear={(choice) => void play("", choice)} />))}
    </article>
  );
}
