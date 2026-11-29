"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { LessonRecorder } from "../lesson-audio";
import { copy, languages, lines, phrases, words, type Language, type Localized } from "./content";
import styles from "./pilot.module.css";

const languageNames = ["中文", "English", "Français", "Русский", "العربية", "Español"];

export function PilotLesson() {
  const [language, setLanguage] = useState<Language>("zh");
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const player = useRef<HTMLAudioElement>(null);
  const request = useRef(0);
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
  }, []);

  async function play(clip: string) {
    const audio = player.current;
    if (!audio) return;
    const version = ++request.current;
    audio.src = `/audio/dining/${clip}.mp3`;
    setStatus("loading");
    try {
      await audio.play();
      if (version === request.current && !audio.paused) setStatus("playing");
    } catch {
      if (version === request.current) setStatus("error");
    }
  }

  function playback(clip: string, title: string, chinese = false) {
    return (
      <button className="lesson-secondary" type="button" onClick={() => void play(clip)}>
        <Volume2 size={16} aria-hidden="true" />
        <span lang={chinese ? "zh-Hans" : language} dir={chinese ? "ltr" : undefined}>{title}</span>
      </button>
    );
  }

  return (
    <article className={styles.lesson} lang={language === "zh" ? "zh-Hans" : language} dir={language === "ar" ? "rtl" : "ltr"}>
      <p className="status">HSK 1 · {t(copy.draft)}</p>
      <h1>{t(copy.title)}</h1>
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

      <audio ref={player} onEnded={() => setStatus("idle")} onError={() => setStatus("error")} />
      <p className={styles.status} role="status">{status !== "idle" && t(copy[status])}</p>

      <section className="panel">
        <h2>{t(copy.words)}</h2>
        <ul className={styles.items}>
          {words.map((word) => (
            <li key={word.serial}>
              {playback(word.audio, word.text, true)}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{word.pinyin}</p>}
              {showTranslation && <p>{t(word.meaning)}</p>}
              {playback(lines[word.example].audio, t(copy.example))}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h2>{t(copy.phrases)}</h2>
        {showTranslation && <p>{t(copy.grammar)}</p>}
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
      </section>
      <section className="panel">
        <h2>{t(copy.text)}</h2>
        {playback("1/dialogue", t(copy.play))}
        <ul className={styles.items}>
          {lines.slice(0, 4).map((line) => (
            <li key={line.text}>
              {playback(line.audio, line.text, true)}
              {showPinyin && <p lang="zh-Latn" dir="ltr">{line.pinyin}</p>}
              {showTranslation && language !== "zh" && <p>{t(line.translation)}</p>}
            </li>
          ))}
        </ul>
        <details>
          <summary>{t(copy.record)}</summary>
          <LessonRecorder t={{
            recordingPrivacy: t(copy.note), recorderUnavailable: t(copy.micError), recordError: t(copy.micError),
            record: t(copy.start), stop: t(copy.stop), requesting: t(copy.request), recording: t(copy.active), playback: t(copy.replay),
          }} />
        </details>
      </section>
    </article>
  );
}
