import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { cloudinaryDestinationUrl } from "@/lib/cloudinary-images";
import { attractionImagesForCountry } from "@/lib/destination-images";
import { PageHero } from "@/components/kit/page-hero";
import { DestinationsGrid } from "@/components/destinations-grid";
import aggregate from "@/data/visa/destinations.aggregate.json";

export const dynamic = "force-dynamic";



export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "common" });
  return buildMetadata({
    locale,
    path: "/destinations",
    title: t("destinationsTitle", { fallback: "Destinations" }),
    description: t("destinationsSubtitle", {
      fallback: "Visa and entry requirements for every country.",
    }),
  });
}

export default async function DestinationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "common" });

  const entries = Object.entries(aggregate)
    .sort(([, a], [, b]) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
    .map(([code, d]) => ({
      code,
      name: d.name,
      region: d.region,
      summary: d.summary,
      visaFree: d.visaFree ?? 0,
      electronic: d.electronic ?? 0,
      voa: d.voa ?? 0,
      embassy: d.embassy ?? 0,
      totalPassports: d.totalPassports ?? 0,
      imageUrl: cloudinaryDestinationUrl(code) ?? `/images/final/destinations/${code.toLowerCase()}.jpg`,
      imagePool: (() => {
        const pool = [...attractionImagesForCountry(code)];
        const cd = cloudinaryDestinationUrl(code);
        if (cd) pool.push(cd);
        pool.push(`/images/final/destinations/${code.toLowerCase()}.jpg`);
        return Array.from(new Set(pool));
      })(),
    }));

  return (
    <>
      <PageHero
        slot="page.destinations.hero"
        heading={t("destinationsTitle", { fallback: "Destinations" })}
        subhead={t("destinationsSubtitle", {
          fallback: "Visa and entry requirements for every country.",
        })}
      />
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-350 px-2.5 sm:px-6">
          <DestinationsGrid entries={entries} />
        </div>
      </section>
    </>
  );
}
