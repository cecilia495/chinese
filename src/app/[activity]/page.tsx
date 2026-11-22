import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { activities, samplesForLevel } from "@/lib/content";
import { dictionaries } from "@/lib/i18n";
import { levels } from "@/lib/learner";
import { getViewer } from "@/lib/preferences";
import { savePreferences } from "../actions";

type PageProps = {
  params: Promise<{ activity: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function ActivityPage({ params, searchParams }: PageProps) {
  const { activity } = await params;
  const { preferences: { locale, level }, user, needsSetup } = await getViewer();
  const t = dictionaries[locale];
  const mode = activities.find((item) => item === activity);

  if (!mode && activity !== "settings" && activity !== "vocabulary" && activity !== "progress") {
    notFound();
  }

  if (needsSetup && activity !== "settings") redirect("/settings");

  const title = mode ? t.modes[mode].title
    : activity === "settings" ? needsSetup ? t.setupTitle : t.settings
    : activity === "vocabulary" ? t.vocabulary : t.progress;
  const { error } = await searchParams;
  const samples = samplesForLevel(level);

  return (
    <section className="subpage">
      {!needsSetup && <Link className="back" href="/">{t.back}</Link>}
      <h1>{title}</h1>
      {activity === "settings" ? (
        <form className="panel preferences" action={savePreferences}>
          <label htmlFor="locale">{t.language}</label>
          <div className="select-wrap">
            <select id="locale" name="locale" defaultValue={locale}>
              <option value="en" lang="en">English</option>
              <option value="zh" lang="zh-Hans">中文</option>
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </div>
          <label htmlFor="level">{t.level}</label>
          <div className="select-wrap">
            <select id="level" name="level" defaultValue={level}>
              {levels.map((item) => <option key={item} value={item}>HSK {item}</option>)}
            </select>
            <ChevronDown size={17} aria-hidden="true" />
          </div>
          <p>{user ? t.syncedPreferences : t.preferences}</p>
          {error === "invalid" && <p className="form-error" role="alert">{t.invalidPreferences}</p>}
          {error === "save" && <p className="form-error" role="alert">{t.saveError}</p>}
          <button className="button" type="submit">{t.save}</button>
        </form>
      ) : (
        <div className="panel">
          {mode && <p className="status">{t.demo} · HSK {level}</p>}
          {mode === "talk" && <p>{t.talkPreview}</p>}
          {mode && mode !== "talk" && (samples.length ? samples.map((sample) => (
            <div key={sample.title.en}>
              <h2>{sample.title[locale]}</h2>
              <p className="status">{t.sampleNotice}</p>
              {mode === "learn" ? <ol>{t.learnPreview.map((step) => <li key={step}>{step}</li>)}</ol> : <p>{t.topicPreview}</p>}
              <blockquote lang="zh-Hans">{sample.prompt}</blockquote>
            </div>
          )) : <p>{t.unavailable}</p>)}
          {(!mode || mode === "talk") && <p>{t.upcoming}</p>}
        </div>
      )}
    </section>
  );
}
