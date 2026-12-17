"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import * as Flags from "country-flag-icons/react/3x2";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { DESTINATIONS, MOST_VISITED_BY_PASSPORT, DEFAULT_FEATURED } from "@/lib/destinations";
import { fullCountryName } from "@/lib/countries";
import type { VisaSummaryRecord } from "@/data/visa";
import { usePassport } from "@/components/providers/passport-provider";
import { useVisaRecords } from "@/components/use-visa-records";

function CardFlag({ code }: { code: string }) {
  const Flag = Flags[code as keyof typeof Flags];
  return (
    <span className="relative inline-block h-6 w-9 shrink-0 overflow-hidden rounded-md ring-1 ring-white/40 [&>svg]:absolute! [&>svg]:inset-0! [&>svg]:h-full! [&>svg]:w-full! [&>svg]:object-cover">
      {Flag ? <Flag title={code} /> : null}
    </span>
  );
}

type DestinationImage = string | { src: string; pool?: string[] };

export function DestinationGrid({
  initialPassport,
  initialRecords,
  destinationImages = {},
}: {
  initialPassport: string;
  initialRecords: VisaSummaryRecord[];
  destinationImages?: Record<string, DestinationImage>;
}) {
  const { passport: passportCode } = usePassport();
  const t = useTranslations("destinations");
  const tv = useTranslations("visaChecker");
  const locale = useLocale();
  const records = useVisaRecords(passportCode, initialPassport, initialRecords);
  const recordByDestination = useMemo(
    () => new Map(records.map((record) => [record.destination, record])),
    [records],
  );
  const [picked, setPicked] = useState<Record<string, string>>({});
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const [key, value] of Object.entries(destinationImages)) {
      if (typeof value === "string") { next[key] = value; continue; }
      const pool = value.pool && value.pool.length > 0 ? value.pool : [value.src];
      next[key] = pool[Math.floor(Math.random() * pool.length)];
    }
    setPicked(next);
  }, [destinationImages]);
  const featuredKey = MOST_VISITED_BY_PASSPORT[passportCode] ?? DEFAULT_FEATURED;

  return (
    <section className="py-10 sm:py-18">
      <div className="mx-auto max-w-350 px-2.5 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:mb-12 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#161B22] sm:text-4xl dark:text-[#F5F6F4]">
              {t("heading")}
            </h2>
            <p className="mt-2 font-body text-[#161B22]/70 dark:text-[#F5F6F4]/70">
              {t("subheading", { country: fullCountryName(passportCode, locale) })}
            </p>
          </div>
        </div>

        <div className="grid grid-flow-row-dense grid-cols-2 auto-rows-32.5 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-4">
          {DESTINATIONS.map((destination) => {
            const requirement = recordByDestination.get(destination.countryCode);
            const isTall = destination.key === featuredKey;
            const raw = destinationImages[destination.key];
            const bgSrc = picked[destination.key] ?? (typeof raw === "string" ? raw : raw?.src);

            return (
              <Link
                key={destination.key}
                href={`/tools/visa-checker?passport=${passportCode}&to=${destination.countryCode}`}
                className={`group relative flex flex-col justify-end overflow-hidden rounded-3xl p-5 transition-transform duration-300 hover:-translate-y-1 ${
                  isTall ? "row-span-4" : "row-span-2"
                }`}
                style={{
                  background: `linear-gradient(155deg, ${destination.accent}CC 0%, #0F2444 65%)`,
                }}
              >
                {bgSrc && (
                  <Image
                    src={bgSrc}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0F2444]/95 via-[#0F2444]/60 to-[#0F2444]/25"
                />
                <div className="relative z-10 mb-auto">
                  <CardFlag code={destination.countryCode} />
                </div>

                <h3 className="relative z-10 font-display text-xl font-semibold text-white sm:text-2xl">
                  {t(`countries.${destination.key}`)}
                </h3>

                <div className="relative z-10 mt-3 border-t border-white/15 pt-3">
                  {requirement ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-body text-sm font-semibold text-white">
                        {tv(`statuses.${requirement.status}`)}
                      </p>
                      <span className="rounded-full bg-white/15 px-2 py-1 font-body text-xs text-white">
                        {requirement.confidence === "verified"
                          ? tv("verifiedBadgeShort")
                          : tv("notIndependentlyVerified")}
                      </span>
                    </div>
                  ) : (
                    <span className="flex items-center gap-1 font-body text-[13px] font-semibold text-white">
                      {t("checkRequirements")}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}