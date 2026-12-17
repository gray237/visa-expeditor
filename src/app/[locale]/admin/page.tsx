import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { auth, isAuthConfigured } from "@/lib/auth/server";
import { isAdminEmail } from "@/lib/auth/isAdmin";
import { signOutAction } from "@/lib/auth/actions";
import aggregate from "@/data/visa/destinations.aggregate.json";
import { getDb } from "@/lib/db";
import { updateApplicationStatus, updateContactStatus } from "@/lib/admin/actions";
import { PassportExtractor } from "@/components/admin/passport-extractor";
import { Globe, LogOut, Mail, Users, FileText, Inbox } from "lucide-react";

export const dynamic = "force-dynamic";

type AppRow = {
  id: string; service: string; purpose: string; passport_country: string; destination: string;
  full_name: string; email: string; phone: string | null; travel_start: string | null; travel_end: string | null;
  message: string | null; status: string; admin_note: string | null; created_at: string;
};
type ContactRow = { id: string; name: string; email: string; topic: string; message: string; status: string; admin_note: string | null; created_at: string; };
type ProfileRow = { id: string; email: string; full_name: string | null; role: string; created_at: string; };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "admin" });
  return buildMetadata({ locale, path: "/admin", title: t("title"), description: t("adminDescription"), noindex: true });
}

function fmtDate(v: string | null | undefined) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

const APP_STATUSES = ["received", "in_review", "submitted", "decision", "delivered", "closed"] as const;
const CONTACT_STATUSES = ["new", "in_review", "replied", "closed", "spam"] as const;

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "admin" });

  if (!isAuthConfigured) {
    return (
      <div className="bg-[#F5F6F4] py-16 sm:py-24"><div className="mx-auto max-w-2xl px-2.5 sm:px-6">
        <div className="rounded-3xl border border-[#B8925A]/30 bg-[#B8925A]/8 p-8">
          <h1 className="font-display text-2xl font-semibold text-[#161B22]">{t("title")}</h1>
          <p className="mt-3 font-body text-sm leading-relaxed text-[#161B22]/65">{t("notConfigured")}</p>
        </div>
      </div></div>
    );
  }

  const { data: session } = await auth.getSession();
  const email = session?.user?.email ?? null;
  if (!email) redirect(`/${locale}/sign-in`);

  if (!isAdminEmail(email)) {
    return (
      <div className="bg-[#F5F6F4] py-16 sm:py-24"><div className="mx-auto max-w-2xl px-2.5 sm:px-6">
        <div className="rounded-3xl border border-[#0F2444]/10 bg-white p-8 shadow-sm">
          <h2 className="font-display text-xl font-semibold text-[#161B22]">{t("notAdmin")}</h2>
          <p className="mt-2 font-body text-sm text-[#161B22]/65">{t("notAdminBody")}</p>
          <p className="mt-4 font-body text-sm text-[#161B22]/60">{t("signedInAs")}: {email}</p>
          <form action={signOutAction}><button type="submit" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#0F2444]/15 px-4 py-2.5 font-body text-sm font-semibold text-[#0F2444]"><LogOut className="h-4 w-4" /> {t("signOut")}</button></form>
        </div>
      </div></div>
    );
  }

  const db = getDb();
  let apps: AppRow[] = [];
  let contacts: ContactRow[] = [];
  let users: ProfileRow[] = [];
  let dbError: string | null = null;
  if (db) {
    try {
      apps = (await db`SELECT id, service, purpose, passport_country, destination, full_name, email, phone, travel_start::text, travel_end::text, message, status, admin_note, created_at::text FROM visa_applications ORDER BY created_at DESC LIMIT 50`) as AppRow[];
      contacts = (await db`SELECT id, name, email, topic, message, status, admin_note, created_at::text FROM contact_messages ORDER BY created_at DESC LIMIT 50`) as ContactRow[];
      users = (await db`SELECT id, email, full_name, role, created_at::text FROM user_profiles ORDER BY created_at DESC LIMIT 50`) as ProfileRow[];
    } catch (e) {
      dbError = e instanceof Error ? e.message : "Database query failed.";
    }
  }

  const destinationCount = Object.keys(aggregate).length;

  return (
    <div className="bg-[#F5F6F4] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-2.5 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-10">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8925A]">{t("eyebrow")}</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#161B22]">{t("title")}</h1>
            <p className="mt-2 font-body text-sm text-[#161B22]/60">{t("signedInAs")}: {email}</p>
          </div>
          <form action={signOutAction}><button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-[#0F2444]/15 px-4 py-2.5 font-body text-sm font-semibold text-[#0F2444] hover:bg-[#0F2444]/5"><LogOut className="h-4 w-4" /> {t("signOut")}</button></form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          <Stat icon={<Inbox className="h-5 w-5 text-[#161B22]/20" />} label="Applications" value={String(apps.length)} />
          <Stat icon={<Mail className="h-5 w-5 text-[#161B22]/20" />} label="Contact messages" value={String(contacts.length)} />
          <Stat icon={<Users className="h-5 w-5 text-[#161B22]/20" />} label="User profiles" value={String(users.length)} />
          <Stat icon={<Globe className="h-5 w-5 text-[#161B22]/20" />} label={t("destinations")} value={t("destinationsCount", { count: destinationCount })} />
        </div>

        {!db && <Notice tone="warn">`DATABASE_URL` is not configured. Lead management and saved extractions require a database.</Notice>}
        {dbError && <Notice tone="error">Database error: {dbError}. Run `db/migrations/001_create_visa_applications.sql` then `002_create_app_tables.sql`.</Notice>}

        <div className="mb-10">
          <PassportExtractor />
        </div>

        <Section title="Applications / leads" icon={<FileText className="h-5 w-5 text-[#0F2444]/40" />}>
          {apps.length === 0 ? <Empty /> : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left font-body text-sm">
                <thead><tr className="border-b border-[#0F2444]/10 text-[#161B22]/55">
                  <th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Name / contact</th><th className="py-3 pr-4">Route</th><th className="py-3 pr-4">Service</th><th className="py-3 pr-4">Status / note</th>
                </tr></thead>
                <tbody>
                  {apps.map((a) => (
                    <tr key={a.id} className="border-b border-[#0F2444]/6 align-top">
                      <td className="py-3 pr-4 whitespace-nowrap text-[#161B22]/65">{fmtDate(a.created_at)}</td>
                      <td className="py-3 pr-4"><div className="font-semibold text-[#161B22]">{a.full_name}</div><div className="text-[#161B22]/65">{a.email}</div>{a.phone && <div className="text-[#161B22]/55">{a.phone}</div>}</td>
                      <td className="py-3 pr-4 whitespace-nowrap">{a.passport_country} → {a.destination}<div className="text-[#161B22]/55">{a.travel_start || "—"} to {a.travel_end || "—"}</div></td>
                      <td className="py-3 pr-4"><div>{a.service}</div><div className="text-[#161B22]/55">{a.purpose}</div></td>
                      <td className="py-3 pr-4 min-w-[260px]">
                        <form action={updateApplicationStatus} className="flex flex-col gap-2">
                          <input type="hidden" name="id" value={a.id} />
                          <select name="status" defaultValue={a.status} className="rounded-lg border border-[#0F2444]/15 px-2 py-2 bg-white">
                            {APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <textarea name="adminNote" defaultValue={a.admin_note ?? ""} rows={2} placeholder="Admin note" className="rounded-lg border border-[#0F2444]/15 px-2 py-2 bg-white" />
                          <button type="submit" className="self-start rounded-lg bg-[#0F2444] px-3 py-2 text-xs font-semibold text-white">Save</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <div className="mt-8 grid gap-8 xl:grid-cols-2">
          <Section title="Contact messages" icon={<Mail className="h-5 w-5 text-[#0F2444]/40" />}>
            {contacts.length === 0 ? <Empty /> : (
              <div className="space-y-4">
                {contacts.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#0F2444]/10 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div><div className="font-semibold text-[#161B22]">{c.name} <span className="font-normal text-[#161B22]/55">&lt;{c.email}&gt;</span></div><div className="text-xs text-[#161B22]/55">{fmtDate(c.created_at)} · {c.topic}</div></div>
                    </div>
                    <p className="mt-2 text-sm text-[#161B22]/75 whitespace-pre-wrap">{c.message}</p>
                    <form action={updateContactStatus} className="mt-3 flex flex-col gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <div className="flex gap-2">
                        <select name="status" defaultValue={c.status} className="rounded-lg border border-[#0F2444]/15 px-2 py-2 bg-white text-sm">
                          {CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button type="submit" className="rounded-lg bg-[#0F2444] px-3 py-2 text-xs font-semibold text-white">Save</button>
                      </div>
                      <textarea name="adminNote" defaultValue={c.admin_note ?? ""} rows={2} placeholder="Admin note" className="rounded-lg border border-[#0F2444]/15 px-2 py-2 bg-white text-sm" />
                    </form>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="User profiles (app table)" icon={<Users className="h-5 w-5 text-[#0F2444]/40" />}>
            {users.length === 0 ? <Empty text="No app user profiles yet. Profiles are created on sign-up (and auth users are managed by Neon Auth)." /> : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left font-body text-sm">
                  <thead><tr className="border-b border-[#0F2444]/10 text-[#161B22]/55"><th className="py-3 pr-4">Email</th><th className="py-3 pr-4">Name</th><th className="py-3 pr-4">Role</th><th className="py-3">Created</th></tr></thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-[#0F2444]/6">
                        <td className="py-3 pr-4">{u.email}</td><td className="py-3 pr-4">{u.full_name || "—"}</td><td className="py-3 pr-4">{u.role}</td><td className="py-3 whitespace-nowrap text-[#161B22]/65">{fmtDate(u.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between mb-2"><span className="font-body text-xs font-semibold text-[#161B22]/50">{label}</span>{icon}</div>
      <p className="font-display text-2xl font-semibold text-[#161B22]">{value}</p>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#0F2444]/10 bg-white p-6 sm:p-8 shadow-sm">
      <div className="flex items-center gap-3 mb-6">{icon}<h2 className="font-display text-lg font-semibold text-[#161B22]">{title}</h2></div>
      {children}
    </section>
  );
}

function Empty({ text = "No records yet." }: { text?: string }) {
  return <p className="font-body text-sm text-[#161B22]/55">{text}</p>;
}

function Notice({ tone, children }: { tone: "warn" | "error"; children: React.ReactNode }) {
  const cls = tone === "error" ? "border-[#B42318]/25 bg-[#B42318]/[0.04] text-[#7A271A]" : "border-[#B8925A]/30 bg-[#B8925A]/[0.06] text-[#6A4A1A]";
  return <div className={`mb-6 rounded-2xl border px-5 py-4 font-body text-sm ${cls}`}>{children}</div>;
}
