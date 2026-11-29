"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Mic, Settings, Square, Volume2 } from "lucide-react";
import { LessonRecorder } from "../lesson-audio";
import { copy, languages, lines as hsk1Lines, phrases as hsk1Phrases, words as hsk1Words, type Language, type Localized } from "./content";
import { hsk2 } from "./hsk2";
import { Hsk2Conversation } from "./hsk2-conversation";
import styles from "./pilot.module.css";

const languageNames = ["中文", "English", "Français", "Русский", "العربية", "Español"];

const hsk1 = { title: copy.title, grammar: copy.grammar, dialogue: "1/dialogue", lines: hsk1Lines,
  phrases: hsk1Phrases, words: hsk1Words.map((word) => ({ ...word, review: false })) };

export function PilotLesson({ level = 1 }: { level?: 1 | 2 }) {
  const lesson = level === 2 ? hsk2 : hsk1;
  const { lines, phrases, words } = lesson;
  const [tab, setTab] = useState<"words" | "phrases" | "text">("words");
  const [shadowing, setShadowing] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [target, setTarget] = useState<string>();
  const [recording, setRecording] = useState<Blob>();
  const [recognized, setRecognized] = useState("");
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionError, setRecognitionError] = useState(false);
  const recognitionRequest = useRef<AbortController | null>(null);
  const [language, setLanguage] = useState<Language>("zh");
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const player = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
  const objectUrl = useRef<string | null>(null);
  const t = (values: Localized) => values[languages.indexOf(language)];

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem("hsk-pilot-language");
        const preferred = languages.find((option) => option === saved);
        if (preferred) setLanguage(preferred);
      } catch {
        // The lesson still works with storage disabled.
      }
    });
    return () => {
      request.current++;
      recognitionRequest.current?.abort();
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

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
        audio.src = `/audio/dining/${clip}.mp3`;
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
      const response = await fetch("/api/learn/hsk2", {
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
    <article className={styles.lesson} lang={language === "zh" ? "zh-Hans" : language} dir={language === "ar" ? "rtl" : "ltr"}>
      <p className="status">HSK {level} · {t(copy.draft)}</p>
      <h1>{t(lesson.title)}</h1>
      <details className={styles.settings}>
        <summary><Settings size={18} aria-hidden="true" /><span className={styles.hiddenLabel}>{t(copy.language)}</span></summary>
        <div className={styles.options}>
        <label>{t(copy.language)}
          <select value={language} onChange={(event) => {
            const option = languages.find((value) => value === event.target.value);
            if (!option) return;
            setLanguage(option);
            try { localStorage.setItem("hsk-pilot-language", option); } catch { /* Optional. */ }
          }}>
            {languages.map((value, index) => <option key={value} value={value} lang={value}>{languageNames[index]}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={showPinyin} onChange={(event) => setShowPinyin(event.target.checked)} />{t(copy.pinyin)}</label>
        <label><input type="checkbox" checked={showTranslation} onChange={(event) => setShowTranslation(event.target.checked)} />{t(copy.translation)}</label>
        </div>
      </details>
      <nav className={styles.tabs} aria-label={t(copy.title)}>
        {(["words", "phrases", "text"] as const).map((key) => <button type="button" key={key}
          className="lesson-secondary" aria-pressed={tab === key} onClick={() => setTab(key)}>{t(copy[key])}</button>)}
      </nav>
      <audio ref={player} onEnded={() => setStatus("idle")} onError={() => setStatus("error")} />
      <div className={styles.status}>
        <span role="status">{status !== "idle" && t(copy[status])}</span>
        {(status === "loading" || status === "playing") && <button type="button" className="lesson-secondary" onClick={stopPlayback} aria-label={t(copy.pause)}><Square size={14} aria-hidden="true" /></button>}
      </div>

      {tab === "words" && <section className="panel">
        <h2>{t(copy.words)}</h2>
        <ul className={`${styles.items} ${styles.wordGrid}`}>
          {words.map((word) => (
            <li key={word.serial}>
              {"audio" in word && word.audio ? playback(word.audio, word.text, true) : <strong lang="zh-Hans" dir="ltr">{word.text}</strong>}
              {"review" in word && word.review && <small>{t(copy.review)}</small>}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{word.pinyin}</p>}
              {showTranslation && <p>{t(word.meaning)}</p>}
              {playback(lines[word.example].audio, t(copy.example))}
            </li>
          ))}
        </ul>
      </section>}
      {tab === "phrases" && <section className="panel">
        <h2>{t(copy.phrases)}</h2>
        {showTranslation && <p>{t(lesson.grammar)}</p>}
        <ul className={styles.items}>
          {phrases.map((phrase) => (
            <li key={phrase.text}>
              {playback(phrase.audio, phrase.text, true)}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{phrase.pinyin}</p>}
              {showTranslation && <p>{t(phrase.translation)}</p>}
              {playback(lines[phrase.example].audio, t(copy.example))}
            </li>
          ))}
        </ul>
      </section>}
      {tab === "text" && <section className="panel">
        <h2>{t(copy.text)}</h2>
        {playback(lesson.dialogue, t(copy.play))}
        <ul className={styles.items}>
          {lines.slice(0, 4).map((line) => (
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
        {level === 2 && <button className="lesson-secondary" type="button" aria-expanded={speaking} onClick={() => setSpeaking(!speaking)}>
          <MessageCircle size={17} aria-hidden="true" />{t(copy.chat)}
        </button>}
      </div>
      {shadowing && <section className="panel">
        {target && <p lang="zh-Hans" dir="ltr">{target}</p>}
        <LessonRecorder onRecordingStart={() => { stopPlayback(); resetRecognition(); }}
          onRecorded={level === 2 ? setRecording : undefined}
          extraAction={level === 2 && recording && <button type="button" className="lesson-secondary"
            disabled={recognizing} onClick={() => void transcribe()}>{recognizing ? "…" : t(copy.transcribe)}</button>}
          t={{
          recordingPrivacy: t(level === 2 ? copy.recognitionPrivacy : copy.note), recorderUnavailable: t(copy.micError), recordError: t(copy.micError),
          record: t(copy.start), stop: t(copy.stop), requesting: t(copy.request), recording: t(copy.active), playback: t(copy.replay),
        }} />
        {recognitionError && <p role="alert">{t(copy.recognitionUnavailable)}</p>}
        {recognized && <p role="status">{t(copy.transcript)} <bdi lang="zh-Hans" dir="ltr">{recognized}</bdi></p>}
      </section>}
      {speaking && <Hsk2Conversation language={language} showTranslation={showTranslation} onHear={(choice) => void play("", choice)} />}
    </article>
  );
}
