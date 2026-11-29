"use client";

import { useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import styles from "./pilot.module.css";

export function WordCard({ word, flip, children }: { word: string; flip: string; children: ReactNode }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <li className={`${styles.wordCard} ${flipped ? styles.revealed : ""}`}>
      <button type="button" className={styles.cardToggle} aria-expanded={flipped}
        aria-label={flipped ? `${flip} · ${word}` : undefined} onClick={() => setFlipped(!flipped)}>
        <bdi lang="zh-Hans" dir="ltr">{word}</bdi>
        {flipped && <RotateCcw size={17} aria-hidden="true" />}
      </button>
      {flipped && <div className={styles.cardBody}>{children}</div>}
    </li>
  );
}
