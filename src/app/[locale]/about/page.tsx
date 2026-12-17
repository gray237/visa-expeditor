import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buildMetadata } from "@/lib/seo";
import { aboutPageConfig } from "@/content/about";
import { PageHero } from "@/components/kit/page-hero";
import { Breadcrumbs } from "@/components/kit/breadcrumbs";
import { ArticleLayout } from "@/components/kit/article-layout";
import { CtaBand } from "@/components/kit/cta-band";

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
  const t = await getTranslations({ locale, namespace: "about" });
  return buildMetadata({
    locale,
    path: "/about",
    title: t("meta.title"),
    description: t("meta.description"),
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "about" });
  const members = [
    { name: t("team.members.0.name"), role: t("team.members.0.role"), bio: t("team.members.0.bio") },
    { name: t("team.members.1.name"), role: t("team.members.1.role"), bio: t("team.members.1.bio") },
    { name: t("team.members.2.name"), role: t("team.members.2.role"), bio: t("team.members.2.bio") },
  ];
  const pricing = [
    { name: t("pricing.items.0.name"), price: t("pricing.items.0.price"), description: t("pricing.items.0.description") },
    { name: t("pricing.items.1.name"), price: t("pricing.items.1.price"), description: t("pricing.items.1.description") },
    { name: t("pricing.items.2.name"), price: t("pricing.items.2.price"), description: t("pricing.items.2.description") },
  ];

  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("breadcrumbs.about"), href: "/about" },
  ];

  return (
    <div className="bg-[#F5F6F4]">
      <PageHero
        slot={aboutPageConfig.slot}
        eyebrow={t("hero.eyebrow")}
        heading={t("hero.heading")}
        subhead={t("hero.subhead")}
      />
      <div className="pt-6">
        <Breadcrumbs items={breadcrumbs} />
      </div>
      <ArticleLayout title={t("hero.heading")} description={t("hero.subhead")}>
        <div className="space-y-6">
          <p>{t("content.p1")}</p>
          <p>{t("content.p2")}</p>
          <p>{t("content.p3")}</p>
          <p>{t("content.p4")}</p>
        </div>
      </ArticleLayout>

      <section className="mx-auto max-w-350 px-2.5 sm:px-6 py-14 sm:py-20">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8925A]">{t("team.eyebrow")}</p>
        <h2 className="mt-2 font-display text-2xl font-semibold text-[#161B22] sm:text-3xl">{t("team.heading")}</h2>
        <p className="mt-3 max-w-2xl font-body text-sm text-[#161B22]/70 sm:text-base">{t("team.subhead")}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {members.map((member) => (
            <div key={member.name} className="rounded-2xl border border-[#0F2444]/10 bg-white p-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F2444]/8 font-display text-lg font-semibold text-[#0F2444]">
                {member.name.split(" ").map((part) => part[0]).join("")}
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold text-[#161B22]">{member.name}</h3>
              <p className="mt-1 font-body text-sm font-medium text-[#B8925A]">{member.role}</p>
              <p className="mt-3 font-body text-sm leading-relaxed text-[#161B22]/70">{member.bio}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-350 px-2.5 sm:px-6 pb-14 sm:pb-20">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#B8925A]">{t("pricing.eyebrow")}</p>
        <h2 className="mt-2 font-display text-2xl font-semibold text-[#161B22] sm:text-3xl">{t("pricing.heading")}</h2>
        <p className="mt-3 max-w-2xl font-body text-sm text-[#161B22]/70 sm:text-base">{t("pricing.subhead")}</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {pricing.map((item) => (
            <div key={item.name} className="rounded-2xl border border-[#0F2444]/10 bg-white p-6">
              <p className="font-body text-sm font-semibold text-[#0F2444]">{item.name}</p>
              <p className="mt-3 font-display text-3xl font-semibold text-[#161B22]">{item.price}</p>
              <p className="mt-3 font-body text-sm leading-relaxed text-[#161B22]/70">{item.description}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 font-body text-sm text-[#161B22]/60">{t("pricing.note")}</p>
      </section>

      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20">
        <CtaBand
          title={t("cta.title")}
          body={t("cta.body")}
          buttonLabel={t("cta.button")}
          buttonHref={aboutPageConfig.ctaHref}
        />
      </div>
    </div>
  );
}
