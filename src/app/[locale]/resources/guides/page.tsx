import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { generateLocaleParams } from "@/lib/page-factories";
import { PageHero } from "@/components/kit/page-hero";
import { Breadcrumbs } from "@/components/kit/breadcrumbs";
import { CtaBand } from "@/components/kit/cta-band";
import { Link } from "@/i18n/navigation";

type RouteArgs = { params: Promise<{ locale: string }> };
export const generateStaticParams = generateLocaleParams;

const GUIDE_SLUGS = ["passport-renewal", "first-passport", "lost-passport", "visa-documents", "entry-requirements", "photo-requirements"] as const;

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "resources" });
  return buildMetadata({ locale, path: "/resources/guides", title: t("guidesPage.meta.title"), description: t("guidesPage.meta.description") });
}

export default async function GuidesPage({ params }: RouteArgs) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "resources" });
  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("breadcrumbs.resources"), href: "/resources" },
    { label: t("guidesPage.hero.heading"), href: "/resources/guides" },
  ];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero slot="page.resources.hero" eyebrow={t("guidesPage.hero.eyebrow")} heading={t("guidesPage.hero.heading")} subhead={t("guidesPage.hero.subhead")} />
      <div className="pt-6"><Breadcrumbs items={breadcrumbs} /></div>
      <section className="mx-auto max-w-350 px-2.5 sm:px-6 py-14 sm:py-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {GUIDE_SLUGS.map((slug) => (
            <Link key={slug} href={`/resources/guides/${slug}`} className="group rounded-2xl border border-[#0F2444]/10 bg-white p-6 transition-colors hover:border-[#B8925A]/40">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8925A]">{t("guidesPage.label")}</p>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#161B22] group-hover:text-[#0F2444]">{t(`guidesPage.items.${slug}.title`)}</h2>
              <p className="mt-3 font-body text-sm leading-relaxed text-[#161B22]/70">{t(`guidesPage.items.${slug}.description`)}</p>
              <p className="mt-4 font-body text-sm font-semibold text-[#0F2444]">{t("guidesPage.readMore")}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20">
        <CtaBand title={t("guidesPage.cta.title")} body={t("guidesPage.cta.body")} buttonLabel={t("guidesPage.cta.button")} buttonHref="/contact" />
      </div>
    </div>
  );
}
