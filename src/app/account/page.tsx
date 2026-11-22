import Link from "next/link";
import { redirect } from "next/navigation";
import { dictionaries } from "@/lib/i18n";
import { getViewer } from "@/lib/preferences";
import { AuthForm, SignOut } from "./auth-form";

export default async function AccountPage() {
  const { preferences, user, accountsEnabled, needsSetup } = await getViewer();
  if (needsSetup) redirect("/settings");

  const t = dictionaries[preferences.locale];

  return (
    <section className="subpage">
      <Link className="back" href="/">{t.back}</Link>
      <h1>{t.account.title}</h1>
      {user ? (
        <div className="panel">
          <p>{user.email}</p>
          <SignOut labels={t.account} />
        </div>
      ) : accountsEnabled ? <AuthForm labels={t.account} /> : <div className="panel"><p>{t.account.disabled}</p></div>}
    </section>
  );
}
