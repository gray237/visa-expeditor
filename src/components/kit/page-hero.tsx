import Image from "next/image";
import type { ImageSlot } from "@/lib/image-slots";
import { getImage } from "@/lib/image-slots";

export type PageHeroProps = {
  slot: ImageSlot;
  heading: string;
  subhead?: string;
  eyebrow?: string;
};

export function PageHero({ slot, heading, subhead, eyebrow }: PageHeroProps) {
  const { src } = getImage(slot);

  return (
    <section className="relative flex min-h-[50vh] items-end overflow-hidden bg-[#0F2444] py-16 sm:min-h-[60vh] sm:py-24">
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        fill
        sizes="100vw"
        className="object-cover object-center"
        priority
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0F2444] via-[#0F2444]/80 to-[#0F2444]/45"
      />
      <div className="relative z-10 mx-auto w-full max-w-350 px-2.5 sm:px-6">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8925A]">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-[#F5F6F4] sm:text-4xl">
            {heading}
          </h1>
          {subhead && (
            <p className="mt-5 max-w-lg font-body text-base text-[#F5F6F4]/85 sm:text-lg">
              {subhead}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
