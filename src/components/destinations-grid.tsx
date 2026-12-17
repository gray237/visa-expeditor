"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import * as Flags from "country-flag-icons/react/3x2";
import { Link } from "@/i18n/navigation";
import { StatusBreakdownBar, StatusPalette, ExpandableSearch } from "@/components/visa-status-ui";

type Entry = {
  code: string;
  name: string;
  region?: string;
  summary?: string;
  visaFree: number;
  electronic: number;
  voa: number;
  embassy: number;
  totalPassports: number;
  imageUrl: string | null;
  imagePool?: string[];
};

function formatRegion(region?: string) {
  if (!region) return "";
  return region
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function DestinationsGrid({
  entries,
}: {
  entries: Entry[];
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>({});
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const e of entries) {
      const pool = e.imagePool && e.imagePool.length > 0 ? e.imagePool : (e.imageUrl ? [e.imageUrl] : []);
      if (pool.length > 0) next[e.code] = pool[Math.floor(Math.random() * pool.length)];
    }
    setPicked(next);
  }, [entries]);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter((e) => e.name.toLowerCase().includes(needle) || e.code.toLowerCase().includes(needle) || (e.region || "").toLowerCase().includes(needle));
  }, [entries, q]);

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#0F2444]/10 pb-4">
        <div className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <StatusPalette compact />
        </div>
        <div className="shrink-0">
          <ExpandableSearch value={q} onChange={setQ} placeholder="Search destinations" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {filtered.map((destination) => {
          const Flag = Flags[destination.code as keyof typeof Flags];
          const imgSrc = picked[destination.code] ?? destination.imageUrl ?? "/images/placeholders/destination-country.svg";
          const regionLabel = formatRegion(destination.region);
          return (
            <Link
              key={destination.code}
              href={`/destinations/${destination.code.toLowerCase()}`}
              className="group relative flex min-h-60 flex-col justify-between overflow-hidden rounded-2xl border border-[#0F2444]/15 bg-[#0F2444] p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B8925A]/70 hover:shadow-[0_14px_34px_-12px_rgba(15,36,68,0.28)]"
            >
              <Image
                src={imgSrc}
                alt={`${destination.name} landmark`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                unoptimized={!picked[destination.code] && !destination.imageUrl}
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0F2444]/95 via-[#0F2444]/75 to-[#0F2444]/40" />
              {Flag && (
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 -right-3 z-[1] h-24 w-32 rotate-[-12deg] opacity-[0.18] [&>svg]:h-full [&>svg]:w-full [&>svg]:object-cover">
                  <Flag />
                </span>
              )}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="h-4 w-6 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-white/35">
                  {Flag ? <Flag title={destination.code} aria-hidden /> : null}
                </span>
                {regionLabel && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#F5E6C8] backdrop-blur-sm">
                    {regionLabel}
                  </span>
                )}
              </div>
              <div className="relative z-10 mt-6">
                <h2 className="font-display text-xl font-semibold text-white line-clamp-1">{destination.name}</h2>
                {destination.summary && (
                  <p className="mt-1.5 line-clamp-2 font-body text-xs leading-relaxed text-white/75">{destination.summary}</p>
                )}
                <div className="mt-3 border-t border-white/15 pt-2.5">
                  <StatusBreakdownBar
                    counts={{ visaFree: destination.visaFree, electronic: destination.electronic, voa: destination.voa, embassy: destination.embassy }}
                    total={destination.totalPassports || destination.visaFree + destination.electronic + destination.voa + destination.embassy}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <p className="mt-8 rounded-2xl border border-[#0F2444]/10 bg-white p-6 text-center font-body text-sm text-[#161B22]/65">No destinations match “{q}”.</p>
      )}
    </>
  );
}
