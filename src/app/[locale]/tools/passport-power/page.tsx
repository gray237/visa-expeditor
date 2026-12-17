import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { generateLocaleParams } from "@/lib/page-factories";
import { PageHero } from "@/components/kit/page-hero";
import { Breadcrumbs } from "@/components/kit/breadcrumbs";
import { PassportPowerTool } from "@/components/passport-power-tool";
import { DataSourceAttribution } from "@/components/data-source-attribution";
import { visaRecordsForPassport, VISA_DESTINATIONS_COUNT } from "@/data/visa";

type RouteArgs = { params: Promise<{ locale: string }> };

export const generateStaticParams = generateLocaleParams;

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "tools" });
  return buildMetadata({
    locale,
    path: "/tools/passport-power",
    title: t("passportPowerPage.meta.title"),
    description: t("passportPowerPage.meta.description"),
  });
}

export default async function PassportPowerPage({ params }: RouteArgs) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools" });
  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("breadcrumbs.tools"), href: "/tools" },
    { label: t("passportPowerPage.hero.heading"), href: "/tools/passport-power" },
  ];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero
        slot="page.tools.hero"
        eyebrow={t("passportPowerPage.hero.eyebrow")}
        heading={t("passportPowerPage.hero.heading")}
        subhead={t("passportPowerPage.hero.subhead")}
      />
      <div className="pt-6">
        <Breadcrumbs items={breadcrumbs} />
      </div>
      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20 pt-8 sm:pt-10">
        <PassportPowerTool
          initialPassport="US"
          initialRecords={visaRecordsForPassport("US")}
          totalDestinations={VISA_DESTINATIONS_COUNT}
        />
        <div className="mt-8">
          <DataSourceAttribution locale={locale} />
        </div>
      </div>
    </div>
  );
}
