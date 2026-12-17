import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { generateLocaleParams } from "@/lib/page-factories";
import { PageHero } from "@/components/kit/page-hero";
import { Breadcrumbs } from "@/components/kit/breadcrumbs";
import { Link } from "@/i18n/navigation";

type RouteArgs = { params: Promise<{ locale: string }> };
export const generateStaticParams = generateLocaleParams;
const POSTS = ["entry-rules-change", "passport-validity-mistakes", "evisa-vs-eta"] as const;

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "resources" });
  return buildMetadata({ locale, path: "/insights", title: t("insightsPage.meta.title"), description: t("insightsPage.meta.description") });
}

export default async function InsightsPage({ params }: RouteArgs) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "resources" });
  const breadcrumbs = [{ label: t("breadcrumbs.home"), href: "/" }, { label: t("insightsPage.hero.heading"), href: "/insights" }];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero slot="page.insights.hero" eyebrow={t("insightsPage.hero.eyebrow")} heading={t("insightsPage.hero.heading")} subhead={t("insightsPage.hero.subhead")} />
      <div className="pt-6"><Breadcrumbs items={breadcrumbs} /></div>
      <section className="mx-auto max-w-350 px-2.5 sm:px-6 py-14 sm:py-20">
        <div className="grid gap-6 md:grid-cols-3">
          {POSTS.map((slug) => (
            <Link key={slug} href={`/insights/${slug}`} className="group rounded-2xl border border-[#0F2444]/10 bg-white p-6 transition-colors hover:border-[#B8925A]/40">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8925A]">{t(`insightsPage.items.${slug}.date`)}</p>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#161B22] group-hover:text-[#0F2444]">{t(`insightsPage.items.${slug}.title`)}</h2>
              <p className="mt-3 font-body text-sm leading-relaxed text-[#161B22]/70">{t(`insightsPage.items.${slug}.description`)}</p>
              <p className="mt-4 font-body text-sm font-semibold text-[#0F2444]">{t("insightsPage.readMore")}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
