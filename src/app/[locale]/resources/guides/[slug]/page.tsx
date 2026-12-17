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

const GUIDE_SLUGS = ["passport-renewal", "first-passport", "lost-passport", "visa-documents", "entry-requirements", "photo-requirements"] as const;
type Slug = (typeof GUIDE_SLUGS)[number];
type RouteArgs = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => GUIDE_SLUGS.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !GUIDE_SLUGS.includes(slug as Slug)) return {};
  const t = await getTranslations({ locale, namespace: "resources" });
  return buildMetadata({ locale, path: `/resources/guides/${slug}`, title: t(`guidesPage.items.${slug}.metaTitle`), description: t(`guidesPage.items.${slug}.metaDescription`) });
}

export default async function GuideDetailPage({ params }: RouteArgs) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale) || !GUIDE_SLUGS.includes(slug as Slug)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "resources" });
  const s = slug as Slug;
  const steps = t.raw(`guidesPage.items.${s}.steps`) as string[];
  const tips = t.raw(`guidesPage.items.${s}.tips`) as string[];
  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("breadcrumbs.resources"), href: "/resources" },
    { label: t("guidesPage.hero.heading"), href: "/resources/guides" },
    { label: t(`guidesPage.items.${s}.title`), href: `/resources/guides/${s}` },
  ];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero slot="page.resources.hero" eyebrow={t("guidesPage.label")} heading={t(`guidesPage.items.${s}.title`)} subhead={t(`guidesPage.items.${s}.description`)} />
      <div className="pt-6"><Breadcrumbs items={breadcrumbs} /></div>
      <ArticleLayout title={t(`guidesPage.items.${s}.title`)} description={t(`guidesPage.items.${s}.intro`)}>
        <h2>{t("guidesPage.stepsHeading")}</h2>
        <ol>
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <h2>{t("guidesPage.tipsHeading")}</h2>
        <ul>
          {tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
        <p><strong>{t("guidesPage.disclaimerLabel")}</strong> {t("guidesPage.disclaimer")}</p>
      </ArticleLayout>
      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20">
        <CtaBand title={t("guidesPage.cta.title")} body={t("guidesPage.cta.body")} buttonLabel={t("guidesPage.cta.button")} buttonHref="/contact" />
      </div>
    </div>
  );
}
