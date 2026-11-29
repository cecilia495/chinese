"use client";

import { useRef, useState, type FormEvent } from "react";
import { Volume2 } from "lucide-react";
import Link from "next/link";
import { copy, languages, type Language, type Localized } from "./content";

const labels = [
  ["用中文回答", "发送", "请先登录或完成学习设置。", "对话暂不可用，请重试。", "打开账号"],
  ["Reply in Chinese", "Send", "Sign in or complete your learning settings first.", "Conversation unavailable. Try again.", "Open account"],
  ["Répondez en chinois", "Envoyer", "Connectez-vous ou terminez la configuration.", "Dialogue indisponible. Réessayez.", "Ouvrir le compte"],
  ["Ответьте по-китайски", "Отправить", "Войдите или завершите настройку.", "Диалог недоступен. Повторите попытку.", "Открыть аккаунт"],
  ["أجب بالصينية", "إرسال", "سجّل الدخول أو أكمل إعدادات التعلّم أولًا.", "الحوار غير متاح. أعد المحاولة.", "فتح الحساب"],
  ["Responde en chino", "Enviar", "Inicia sesión o completa primero tus ajustes.", "Conversación no disponible. Inténtalo de nuevo.", "Abrir cuenta"],
];

const meanings: Localized[] = [
  ["很好吃。你想吃鱼还是面条儿？", "It’s very good. Would you like fish or noodles?", "C’est délicieux. Vous voulez du poisson ou des nouilles ?", "Очень вкусно. Хотите рыбу или лапшу?", "إنه لذيذ جدًا. أتريد السمك أم المعكرونة؟", "Está muy rico. ¿Quieres pescado o fideos?"],
  ["好。你还想吃什么？", "Okay. What else would you like to eat?", "D’accord. Que voulez-vous manger d’autre ?", "Хорошо. Что ещё хотите съесть?", "حسنًا. ماذا تريد أن تأكل أيضًا؟", "De acuerdo. ¿Qué más quieres comer?"],
  ["好。你想喝茶吗？", "Okay. Would you like some tea?", "D’accord. Vous voulez du thé ?", "Хорошо. Хотите чаю?", "حسنًا. هل تريد شايًا؟", "De acuerdo. ¿Quieres té?"],
  ["好的，谢谢！", "Okay, thank you!", "D’accord, merci !", "Хорошо, спасибо!", "حسنًا، شكرًا!", "¡De acuerdo, gracias!"],
  ["你想吃鱼吗？", "Would you like some fish?", "Vous voulez du poisson ?", "Хотите рыбу?", "هل تريد أن تأكل السمك؟", "¿Quieres comer pescado?"],
];

export function Hsk2Conversation({ language, onHear, showTranslation }: {
  language: Language;
  onHear: (choice: number) => void;
  showTranslation: boolean;
}) {
  const [turns, setTurns] = useState<{ text: string; reply: string; choice: number }[]>([]);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "login" | "error">("idle");
  const pending = useRef(false);
  const locale = languages.indexOf(language);
  const [label, send, login, error, account] = labels[locale];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = text.trim();
    if (!input || pending.current) return;
    pending.current = true;
    setState("busy");
    try {
      const response = await fetch("/api/learn/hsk2", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({ text: input, history: turns.slice(-4).map((turn) => turn.text) }),
      });
      if (response.status === 401) {
        setState("login");
        return;
      }
      if (!response.ok) throw new Error();
      const { reply, choice } = await response.json() as { reply: string; choice: number };
      setTurns((previous) => [...previous, { text: input, reply, choice }]);
      setText("");
      setState("idle");
    } catch {
      setState("error");
    } finally {
      pending.current = false;
    }
  }

  return (
    <section className="panel">
      <p lang="zh-Hans" dir="ltr">你好！你想吃鱼还是面条儿？</p>
      <ol aria-live="polite">
        {turns.map((turn, index) => <li key={index}><p lang="zh-Hans" dir="ltr">{turn.text}</p><button type="button" className="lesson-secondary" aria-label={`${copy.play[locale]} ${turn.reply}`} onClick={() => onHear(turn.choice)}>
          <Volume2 size={16} aria-hidden="true" /><bdi lang="zh-Hans" dir="ltr">{turn.reply}</bdi>
        </button>
        {showTranslation && language !== "zh" && <p>{meanings[turn.choice]?.[locale]}</p>}
        </li>)}
      </ol>
      <form className="preferences" onSubmit={submit} aria-busy={state === "busy"}>
        <label htmlFor="hsk2-message">{label}</label>
        <textarea id="hsk2-message" lang="zh-Hans" dir="ltr" rows={2} maxLength={150} value={text}
          onChange={(event) => setText(event.target.value)} disabled={state === "busy"} />
        <button type="submit" className="button" disabled={state === "busy" || !text.trim()}>{state === "busy" ? "…" : send}</button>
      </form>
      {state === "login" && <p role="status">{login} <Link href="/account">{account}</Link></p>}
      {state === "error" && <p role="alert">{error}</p>}
    </section>
  );
}
