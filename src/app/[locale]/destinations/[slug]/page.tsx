import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import * as Flags from "country-flag-icons/react/3x2";
import { ArrowRight, Globe2, MapPin, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { cloudinaryDestinationUrl, attractionImageSrc } from "@/lib/cloudinary-images";
import { DESTINATIONS } from "@/lib/destinations";
import { DESTINATIONS_WITH_GUIDES } from "@/lib/destination-guides";
import aggregate from "@/data/visa/destinations.aggregate.json";

export const dynamic = "force-dynamic";

type AggregateEntry = (typeof aggregate)[keyof typeof aggregate];

function slugifyName(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function resolveDestination(slug: string): { code: string; data: AggregateEntry } | null {
  const normalized = slug.trim().toLowerCase();
  const upper = normalized.toUpperCase();
  if (upper in aggregate) {
    return { code: upper, data: aggregate[upper as keyof typeof aggregate] };
  }
  for (const [code, entry] of Object.entries(aggregate)) {
    if (slugifyName(entry.name) === normalized) {
      return { code, data: entry };
    }
  }
  return null;
}

function formatRegion(region?: string) {
  if (!region) return "";
  return region
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const resolved = resolveDestination(slug);
  if (!resolved) return {};
  return buildMetadata({
    locale,
    path: `/destinations/${resolved.code.toLowerCase()}`,
    title: `${resolved.data.name} — Visa & Travel Guide`,
    description:
      resolved.data.summary?.slice(0, 155) ||
      `Entry requirements, visa breakdown, and travel highlights for ${resolved.data.name}.`,
  });
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const resolved = resolveDestination(slug);
  if (!resolved) notFound();

  const { code, data } = resolved;
  const Flag = Flags[code as keyof typeof Flags];
  const remoteSrc = cloudinaryDestinationUrl(code);
  const heroSrc = remoteSrc ?? "/images/placeholders/destination-country.svg";
  const regionLabel = formatRegion(data.region);

  const featured = DESTINATIONS.find((item) => item.countryCode === code);
  const hasGuide = featured ? DESTINATIONS_WITH_GUIDES.includes(featured.key) : false;
  const tg = await getTranslations("destinationGuides");
  const tv = await getTranslations("visaChecker");

  const guideOverview =
    hasGuide && featured ? (tg.raw(`${featured.key}.overview`) as string[]) : [];
  const guideAttractions =
    hasGuide && featured
      ? (tg.raw(`${featured.key}.attractions`) as { name: string; description: string }[])
      : [];

  // Fallback: show downloaded attraction images even when no curated text guide exists.
  let galleryImages: { src: string; alt: string }[] = [];
  if (guideAttractions.length === 0) {
    try {
      const dir = path.join(process.cwd(), "public/images/final/attractions");
      const prefix = `${code.toLowerCase()}-`;
      const files = fs.existsSync(dir)
        ? fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".jpg")).sort()
        : [];
      galleryImages = files.slice(0, 5).map((f) => {
        const name = f
          .replace(/\.jpg$/i, "")
          .replace(new RegExp(`^${prefix}\\d+-`), "")
          .replace(/-/g, " ")
          .replace(/\b\w/g, (m) => m.toUpperCase());
        return { src: `/images/final/attractions/${f}`, alt: name || data.name };
      });
    } catch {
      galleryImages = [];
    }
  }

  const related = Object.entries(aggregate)
    .filter(([otherCode, entry]) => otherCode !== code && entry.region === data.region)
    .slice(0, 4);

  return (
    <div className="pb-20">
      <section className="relative flex min-h-80 items-end overflow-hidden bg-[#0F2444] py-16 sm:min-h-[420px] sm:py-24">
        <Image
          src={heroSrc}
          alt={data.name}
          fill
          sizes="100vw"
          unoptimized={!remoteSrc}
          className="object-cover object-center"
          priority
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0F2444] via-[#0F2444]/80 to-[#0F2444]/40"
        />
        {Flag && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 right-6 z-[1] h-36 w-52 rotate-[-8deg] opacity-[0.16] [&>svg]:h-full [&>svg]:w-full [&>svg]:object-cover"
          >
            <Flag />
          </span>
        )}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            {Flag && (
              <span className="h-6 w-9 overflow-hidden rounded-[3px] ring-1 ring-white/40">
                <Flag title={code} aria-hidden />
              </span>
            )}
            {regionLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#F5E6C8] backdrop-blur-sm">
                <Globe2 className="h-3.5 w-3.5" />
                {regionLabel}
              </span>
            )}
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold text-white sm:text-5xl">
            {data.name}
          </h1>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/tools/visa-checker?to=${code}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B8925A] px-5 py-3 text-sm font-semibold text-[#0F2444] transition-colors hover:bg-[#caa56c]"
            >
              Check Visa for Your Passport
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/start?to=${code}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              {tv("startApplication")}
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-12 px-2.5 sm:px-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-5 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-wider text-[#161B22]/55">
              Visa-free passports
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-[#0F2444]">
              {data.visaFree}
            </p>
            <p className="mt-1 text-xs text-[#161B22]/60">
              out of {data.totalPassports} passports tracked
            </p>
          </div>
          <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-5 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-wider text-[#161B22]/55">
              Electronic (eVisa / eTA)
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-[#0F2444]">
              {data.electronic}
            </p>
            <p className="mt-1 text-xs text-[#161B22]/60">online pre-travel authorization</p>
          </div>
          <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-5 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-wider text-[#161B22]/55">
              Visa on arrival
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-[#0F2444]">
              {data.voa}
            </p>
            <p className="mt-1 text-xs text-[#161B22]/60">issued at port of entry</p>
          </div>
          <div className="rounded-2xl border border-[#0F2444]/10 bg-white p-5 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-wider text-[#161B22]/55">
              Embassy visa required
            </p>
            <p className="mt-2 font-display text-3xl font-bold text-[#0F2444]">
              {data.embassy}
            </p>
            <p className="mt-1 text-xs text-[#161B22]/60">consular application needed</p>
          </div>
        </section>

        <section className="rounded-3xl border border-[#0F2444]/10 bg-white p-7 shadow-sm sm:p-9">
          <div className="flex items-center gap-2 text-[#8A6D3F]">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="font-display text-2xl font-semibold text-[#161B22]">
              Entry &amp; Visa Overview
            </h2>
          </div>
          {data.summary && (
            <p className="mt-4 font-body text-base leading-relaxed text-[#161B22]/80">
              {data.summary}
            </p>
          )}
          {guideOverview.map((paragraph, index) => (
            <p
              key={index}
              className="mt-3 font-body text-base leading-relaxed text-[#161B22]/75"
            >
              {paragraph}
            </p>
          ))}
        </section>

        {(guideAttractions.length > 0 || galleryImages.length > 0) && (
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#161B22]">
              {hasGuide && featured ? tg(`${featured.key}.attractionsHeading`) : `Top sights in ${data.name}`}
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guideAttractions.length > 0
                ? guideAttractions.map((attraction, index) => {
                    const img = attractionImageSrc(`${code.toLowerCase()}-${index + 1}-${attraction.name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`);
                    return (
                      <article key={index} className="overflow-hidden rounded-2xl border border-[#0F2444]/10 bg-white shadow-sm">
                        {img && (
                          <div className="relative h-44 w-full bg-[#0F2444]/5">
                            <Image src={img} alt={attraction.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                          </div>
                        )}
                        <div className="p-5">
                          <div className="flex items-center gap-2 text-[#8A6D3F]">
                            <MapPin className="h-4 w-4 shrink-0" />
                            <h3 className="font-display text-base font-semibold text-[#161B22]">{attraction.name}</h3>
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-[#161B22]/75">{attraction.description}</p>
                        </div>
                      </article>
                    );
                  })
                : galleryImages.map((img, index) => (
                    <article key={index} className="overflow-hidden rounded-2xl border border-[#0F2444]/10 bg-white shadow-sm">
                      <div className="relative h-52 w-full bg-[#0F2444]/5">
                        <Image src={img.src} alt={img.alt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-2 text-[#8A6D3F]">
                          <MapPin className="h-4 w-4 shrink-0" />
                          <h3 className="font-display text-base font-semibold text-[#161B22]">{img.alt}</h3>
                        </div>
                      </div>
                    </article>
                  ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#161B22]">
                More in {regionLabel}
              </h2>
              <Link
                href="/destinations"
                className="text-sm font-semibold text-[#72572F] underline underline-offset-4 hover:text-[#0F2444]"
              >
                All destinations →
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map(([relCode, relEntry]) => {
                const relImg =
                  cloudinaryDestinationUrl(relCode) ??
                  "/images/placeholders/destination-country.svg";
                const RelFlag = Flags[relCode as keyof typeof Flags];
                return (
                  <Link
                    key={relCode}
                    href={`/destinations/${relCode.toLowerCase()}`}
                    className="group relative flex min-h-44 flex-col justify-end overflow-hidden rounded-2xl bg-[#0F2444] p-4 shadow-sm transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <Image
                      src={relImg}
                      alt={relEntry.name}
                      fill
                      sizes="(max-width: 640px) 100vw, 25vw"
                      unoptimized={!cloudinaryDestinationUrl(relCode)}
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0F2444]/95 via-[#0F2444]/70 to-[#0F2444]/30"
                    />
                    <div className="relative z-10 flex items-center gap-2">
                      {RelFlag && (
                        <span className="h-3.5 w-5 overflow-hidden rounded-[2px] ring-1 ring-white/30">
                          <RelFlag title={relCode} aria-hidden />
                        </span>
                      )}
                      <span className="font-display text-base font-semibold text-white">
                        {relEntry.name}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
