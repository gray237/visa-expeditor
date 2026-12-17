import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import * as Flags from "country-flag-icons/react/3x2";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { cloudinaryDestinationUrl } from "@/lib/cloudinary-images";
import aggregate from "@/data/visa/destinations.aggregate.json";

export const dynamic = "force-dynamic";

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

  const entries = Object.entries(aggregate).sort(([, a], [, b]) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10">
          <h1 className="font-display text-3xl font-semibold text-[#161B22] sm:text-4xl">
            {t("destinationsTitle", { fallback: "Destinations" })}
          </h1>
          <p className="mt-2 font-body text-sm text-[#161B22]/65 sm:text-base">
            {t("destinationsSubtitle", {
              fallback: "Visa and entry requirements for every country.",
            })}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map(([code, destination]) => {
            const Flag = Flags[code as keyof typeof Flags];
            const remoteSrc = cloudinaryDestinationUrl(code);
            const imgSrc = remoteSrc ?? "/images/placeholders/destination-country.svg";
            const regionLabel = formatRegion(destination.region);

            return (
              <Link
                key={code}
                href={`/destinations/${code.toLowerCase()}`}
                className="group relative flex min-h-60 flex-col justify-between overflow-hidden rounded-2xl border border-[#0F2444]/15 bg-[#0F2444] p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B8925A]/70 hover:shadow-[0_14px_34px_-12px_rgba(15,36,68,0.28)]"
              >
                <Image
                  src={imgSrc}
                  alt={`${destination.name} landmark`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  unoptimized={!remoteSrc}
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0F2444]/95 via-[#0F2444]/75 to-[#0F2444]/40"
                />
                {Flag && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -right-3 z-[1] h-24 w-32 rotate-[-12deg] opacity-[0.18] [&>svg]:h-full [&>svg]:w-full [&>svg]:object-cover"
                  >
                    <Flag />
                  </span>
                )}

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-white/35">
                    {Flag ? <Flag title={code} aria-hidden /> : null}
                  </span>
                  {regionLabel && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#F5E6C8] backdrop-blur-sm">
                      {regionLabel}
                    </span>
                  )}
                </div>

                <div className="relative z-10 mt-6">
                  <h2 className="font-display text-xl font-semibold text-white line-clamp-1">
                    {destination.name}
                  </h2>
                  {destination.summary && (
                    <p className="mt-1.5 line-clamp-2 font-body text-xs leading-relaxed text-white/75">
                      {destination.summary}
                    </p>
                  )}
                  <p className="mt-3 border-t border-white/15 pt-2.5 font-body text-xs font-medium text-[#E2C58F]">
                    {destination.visaFree} visa-free · {destination.electronic} eVisa ·{" "}
                    {destination.voa} VoA · {destination.embassy} embassy
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
