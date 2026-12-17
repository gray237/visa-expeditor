import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { visaRecordsForPassport } from "@/data/visa";
import { DESTINATIONS } from "@/lib/destinations";
import { cloudinaryDestinationUrl } from "@/lib/cloudinary-images";
import { attractionImagesForCountry } from "@/lib/destination-images";
import { getImage, type ImageSlot } from "@/lib/image-slots";
import { Hero } from "@/components/hero";
import { DestinationGrid } from "@/components/destination-grid";
import { Services } from "@/components/services";
import { ImmigrationShowcase } from "@/components/immigration-showcase";
import { HowItWorks } from "@/components/how-it-works";
import { Comparison } from "@/components/comparison";
import { CtaCarousel } from "@/components/cta-carousel";

import enMeta from "../../../messages/en/meta.json";
import esMeta from "../../../messages/es/meta.json";
import frMeta from "../../../messages/fr/meta.json";

type Meta = typeof enMeta;
const META_BY_LOCALE: Record<string, Meta> = { en: enMeta, es: esMeta, fr: frMeta };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const meta = META_BY_LOCALE[locale] ?? META_BY_LOCALE.en;
  return buildMetadata({
    locale,
    path: "/",
    title: meta.home.title,
    description: meta.home.description,
  });
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const defaultPassport = "US";
  const destinationImages = Object.fromEntries(
    DESTINATIONS.map((item) => {
      const slot = `destination.${item.key}.card` as ImageSlot;
      const local = `/images/final/destinations/${item.countryCode.toLowerCase()}.jpg`;
      const pool = [...attractionImagesForCountry(item.countryCode)];
      const cd = cloudinaryDestinationUrl(item.countryCode);
      if (cd) pool.push(cd);
      pool.push(local);
      const fallback = cd ?? local ?? getImage(slot).src;
      return [item.key, { src: fallback, pool: Array.from(new Set(pool)) }];
    }),
  );

  return (
    <>
      <Hero />
      <DestinationGrid
        initialPassport={defaultPassport}
        initialRecords={visaRecordsForPassport(defaultPassport)}
        destinationImages={destinationImages}
      />
      <Services />
      <ImmigrationShowcase />
      <HowItWorks />
      <Comparison />
      <CtaCarousel />
    </>
  );
}