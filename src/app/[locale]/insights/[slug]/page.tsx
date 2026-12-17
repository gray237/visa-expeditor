import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { PageHero } from "@/components/kit/page-hero";
import { Breadcrumbs } from "@/components/kit/breadcrumbs";
import { ArticleLayout } from "@/components/kit/article-layout";
import { CtaBand } from "@/components/kit/cta-band";

const SLUGS = ["entry-rules-change", "passport-validity-mistakes", "evisa-vs-eta"] as const;
type Slug = (typeof SLUGS)[number];
type RouteArgs = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => SLUGS.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !SLUGS.includes(slug as Slug)) return {};
  const t = await getTranslations({ locale, namespace: "resources" });
  return buildMetadata({ locale, path: `/insights/${slug}`, title: t(`insightsPage.items.${slug}.metaTitle`), description: t(`insightsPage.items.${slug}.metaDescription`) });
}

export default async function InsightPage({ params }: RouteArgs) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !SLUGS.includes(slug as Slug)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "resources" });
  const s = slug as Slug;
  const body = t.raw(`insightsPage.items.${s}.body`) as string[];
  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("insightsPage.hero.heading"), href: "/insights" },
    { label: t(`insightsPage.items.${s}.title`), href: `/insights/${s}` },
  ];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero slot="page.insights.hero" eyebrow={t("insightsPage.hero.eyebrow")} heading={t(`insightsPage.items.${s}.title`)} subhead={t(`insightsPage.items.${s}.description`)} />
      <div className="pt-6"><Breadcrumbs items={breadcrumbs} /></div>
      <ArticleLayout title={t(`insightsPage.items.${s}.title`)} description={t(`insightsPage.items.${s}.intro`)}>
        {body.map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
        <p><strong>{t("guidesPage.disclaimerLabel")}</strong> {t("guidesPage.disclaimer")}</p>
      </ArticleLayout>
      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20">
        <CtaBand title={t("guidesPage.cta.title")} body={t("guidesPage.cta.body")} buttonLabel={t("guidesPage.cta.button")} buttonHref="/contact" />
      </div>
    </div>
  );
}
