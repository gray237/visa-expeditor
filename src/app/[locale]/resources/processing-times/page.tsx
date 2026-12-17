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
import { DESTINATIONS } from "@/lib/destinations";
import { countryName } from "@/lib/countries";

type RouteArgs = { params: Promise<{ locale: string }> };
export const generateStaticParams = generateLocaleParams;

const OFFICIAL_LINKS: Record<string, { label: string; url: string }[]> = {
  US: [{ label: "U.S. State Department passport processing times", url: "https://travel.state.gov/content/travel/en/passports/how-apply/processing-times.html" }],
  GB: [{ label: "GOV.UK passport processing times", url: "https://www.gov.uk/renew-adult-passport" }],
  CA: [{ label: "Canada passport processing times", url: "https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/processing-times.html" }],
  AU: [{ label: "Australian passport processing times", url: "https://www.passports.gov.au/passport-processing-times" }],
  IE: [{ label: "Irish passport processing times", url: "https://www.ireland.ie/en/dfa/passports/turnaround-times/" }],
  JP: [{ label: "Ministry of Foreign Affairs of Japan", url: "https://www.mofa.go.jp/j_info/visit/visa/" }],
  MX: [{ label: "Mexico visa information (SRE)", url: "https://www.gob.mx/sre/acciones-y-programas/visas" }],
  FR: [{ label: "France-Visas official portal", url: "https://france-visas.gouv.fr/" }],
  DE: [{ label: "German Federal Foreign Office visas", url: "https://www.auswaertiges-amt.de/en/visa-service" }],
  IT: [{ label: "Italian Ministry of Foreign Affairs visas", url: "https://vistoperitalia.esteri.it/home/en" }],
  ES: [{ label: "Spain visa portal (MAEC)", url: "https://www.exteriores.gob.es/en/ServiciosAlCiudadano/Paginas/Servicios-consulares/Visados.aspx" }],
  TH: [{ label: "Thai E-Visa official portal", url: "https://www.thaievisa.go.th/" }],
  AE: [{ label: "UAE visa information", url: "https://u.ae/en/information-and-services/visa-and-emirates-id" }],
  KR: [{ label: "Korea Visa Portal", url: "https://www.visa.go.kr/" }],
  SG: [{ label: "ICA Singapore entry/visa services", url: "https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements" }],
  NZ: [{ label: "Immigration New Zealand processing times", url: "https://www.immigration.govt.nz/process-times/" }],
  CH: [{ label: "Swiss State Secretariat for Migration", url: "https://www.sem.admin.ch/sem/en/home/themen/einreise.html" }],
  NL: [{ label: "Netherlands visa information", url: "https://www.netherlandsworldwide.nl/visa-the-netherlands" }],
};

export async function generateMetadata({ params }: RouteArgs): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "resources" });
  return buildMetadata({ locale, path: "/resources/processing-times", title: t("processingPage.meta.title"), description: t("processingPage.meta.description") });
}

export default async function ProcessingTimesPage({ params }: RouteArgs) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "resources" });
  const breadcrumbs = [
    { label: t("breadcrumbs.home"), href: "/" },
    { label: t("breadcrumbs.resources"), href: "/resources" },
    { label: t("processingPage.hero.heading"), href: "/resources/processing-times" },
  ];
  return (
    <div className="bg-[#F5F6F4]">
      <PageHero slot="page.resources.hero" eyebrow={t("processingPage.hero.eyebrow")} heading={t("processingPage.hero.heading")} subhead={t("processingPage.hero.subhead")} />
      <div className="pt-6"><Breadcrumbs items={breadcrumbs} /></div>
      <section className="mx-auto max-w-350 px-2.5 sm:px-6 py-14 sm:py-20">
        <div className="max-w-3xl">
          <h2 className="font-display text-2xl font-semibold text-[#161B22]">{t("processingPage.whatAffects.heading")}</h2>
          <ul className="mt-5 space-y-3 font-body text-sm leading-relaxed text-[#161B22]/75 sm:text-base">
            {(t.raw("processingPage.whatAffects.items") as string[]).map((item) => (
              <li key={item} className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8925A]" />{item}</li>
            ))}
          </ul>
          <p className="mt-6 rounded-2xl border border-[#B8925A]/25 bg-[#B8925A]/6 p-4 font-body text-sm text-[#161B22]/75">{t("processingPage.note")}</p>
        </div>

        <div className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-[#161B22]">{t("processingPage.official.heading")}</h2>
          <p className="mt-2 max-w-2xl font-body text-sm text-[#161B22]/70">{t("processingPage.official.subhead")}</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {DESTINATIONS.map((d) => {
              const links = OFFICIAL_LINKS[d.countryCode] ?? [];
              return (
                <div key={d.key} className="rounded-2xl border border-[#0F2444]/10 bg-white p-5">
                  <p className="font-body text-sm font-semibold text-[#161B22]">{countryName(d.countryCode, locale)}</p>
                  {links.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {links.map((link) => (
                        <li key={link.url}>
                          <a href={link.url} target="_blank" rel="noreferrer" className="font-body text-sm text-[#72572F] underline underline-offset-2">{link.label}</a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 font-body text-sm text-[#161B22]/60">{t("processingPage.official.checkEmbassy")}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-350 px-2.5 sm:px-6 pb-20">
        <CtaBand title={t("processingPage.cta.title")} body={t("processingPage.cta.body")} buttonLabel={t("processingPage.cta.button")} buttonHref="/contact" />
      </div>
    </div>
  );
}
