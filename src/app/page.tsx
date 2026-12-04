import Image from "next/image";
import { connection } from "next/server";
import { ArrowDown, Disc3 } from "lucide-react";
import { brand, currency, formatPrice, inscripcion, reglas, site, torneo } from "@/content/torneo";
import { CupoPill, CupoProvider } from "@/components/cupo";
import { CupoSection } from "@/components/cupo-section";
import { F2FShader } from "@/components/f2f-shader";
import { RegistroForm } from "@/components/registro-form";
import { Reveal } from "@/components/reveal";
import { cupo } from "@/lib/server/registrations";
import type { Cupo } from "@/lib/registro";

async function initialCupo(): Promise<Cupo> {
  try {
    return await cupo();
  } catch (err) {
    console.error("[page:cupo]", err);
    return { total: inscripcion.capacity, paid: 0, reserved: 0, left: inscripcion.capacity };
  }
}

/** Datos estructurados (schema.org Event) para buscadores. */
const jsonLd = (left: number) => ({
  "@context": "https://schema.org",
  "@type": "Event",
  name: site.title,
  description: site.description,
  startDate: torneo.startsAt,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  image: [new URL(site.ogImage, site.url).toString()],
  location: { "@type": "Place", name: torneo.city, address: { "@type": "PostalAddress", addressLocality: torneo.city, addressRegion: "Chihuahua", addressCountry: "MX" } },
  organizer: { "@type": "Organization", name: "Fadex Labs", url: site.url },
  offers: {
    "@type": "Offer",
    name: "Inscripción por integrante",
    price: inscripcion.price,
    priceCurrency: currency.toUpperCase(),
    url: `${site.url}/#registro`,
    availability: left > 0 ? "https://schema.org/LimitedAvailability" : "https://schema.org/SoldOut",
  },
});

/** Logo oficial: archivo original sin modificar, sobre una placa de su mismo color de fondo y con área de seguridad. */
function Logo({ size, priority = false, className = "" }: { size: number; priority?: boolean; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[22%] ring-1 ring-purple/30 ${className}`} style={{ background: brand.logoBg, width: size, height: size }}>
      <Image src={brand.logo} alt="Fadex Labs" width={size} height={size} priority={priority} className="size-full" />
    </div>
  );
}

export default async function Home() {
  await connection(); // el cupo es en vivo: render por request
  const initial = await initialCupo();

  return (
    <CupoProvider initial={initial}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(initial.left)).replace(/</g, "\\u003c") }} />
      {/* Navegación */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line/60 bg-void/70 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <a href="#top" className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-[0.18em]">
            <Disc3 className="size-5 text-purple" aria-hidden />
            F2F
          </a>
          <div className="ml-auto flex items-center gap-2">
            <CupoPill />
            <a
              href="#registro"
              className="label inline-flex min-h-10 items-center rounded-full bg-purple px-4 text-[10px] text-snow transition-colors hover:bg-[#9b47ff]"
            >
              Inscribirme
            </a>
          </div>
        </nav>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden px-4 pb-16 pt-28 sm:px-8">
          <div className="absolute inset-0 -z-20 bg-[radial-gradient(60%_50%_at_50%_45%,rgb(138_43_255/0.18),transparent_70%)]" aria-hidden />
          <F2FShader className="absolute inset-0 -z-10 size-full" />
          <div className="absolute inset-0 -z-10 dot-grid opacity-40 [mask-image:radial-gradient(70%_60%_at_50%_50%,black,transparent)]" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-void" aria-hidden />

          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <Reveal className="mb-8 lg:hidden">
                <Logo size={92} priority />
              </Reveal>
              <Reveal>
                <p className="label flex items-center gap-3 text-[10px] text-lilac sm:text-[11px]">
                  <span className="h-px w-8 bg-purple" aria-hidden />
                  {torneo.eyebrow} · {torneo.city}
                </p>
              </Reveal>
              <Reveal delay={0.08}>
                <h1 className="mt-6 font-display font-black uppercase leading-[0.9] tracking-tight">
                  <span className="block text-[clamp(1.1rem,3.4vw,1.75rem)] tracking-[0.3em] text-mute">Torneo de DJs</span>
                  <span className="mt-2 block text-[clamp(4.5rem,17vw,11rem)]">
                    F<span className="text-gradient">2</span>F
                  </span>
                </h1>
              </Reveal>
              <Reveal delay={0.16}>
                <p className="mt-5 max-w-lg text-lg text-snow/85 sm:text-xl">
                  En parejas, cara a cara. <strong className="font-semibold text-snow">{torneo.tagline}</strong>
                </p>
              </Reveal>

              <Reveal delay={0.24}>
                <div className="mt-9 flex flex-wrap items-end gap-x-10 gap-y-6">
                  <div>
                    <p className="label text-[10px] text-mute">Premio</p>
                    <p className="mt-1 font-display text-[clamp(2.5rem,7vw,4rem)] font-black leading-none">{formatPrice(torneo.prize)}</p>
                  </div>
                  <dl className="flex gap-6 sm:gap-8">
                    {torneo.facts.map((f) => (
                      <div key={f.v}>
                        <dt className="label text-[9px] text-mute">{f.v}</dt>
                        <dd className="font-display text-3xl font-bold text-lilac">{f.k}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </Reveal>

              <Reveal delay={0.32}>
                <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <a
                    href="#registro"
                    className="group inline-flex min-h-15 items-center justify-center gap-3 rounded-2xl bg-purple px-8 font-display text-base font-bold uppercase tracking-wider text-snow shadow-[0_10px_40px_-10px_var(--color-purple)] transition-all hover:bg-[#9b47ff] hover:shadow-[0_10px_50px_-6px_var(--color-purple)]"
                  >
                    Inscríbete · {formatPrice(inscripcion.price)}
                    <ArrowDown className="size-5 transition-transform group-hover:translate-y-0.5" aria-hidden />
                  </a>
                  <p className="text-sm text-mute sm:ml-3">
                    por integrante · arranca <span className="text-snow">{torneo.startLabel}</span>
                  </p>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.2} className="hidden justify-self-end lg:col-span-4 lg:block">
              <Logo size={300} priority />
            </Reveal>
          </div>
        </section>

        <CupoSection />

        {/* Registro */}
        <section id="registro" className="relative scroll-mt-16 px-4 pb-28 pt-8 sm:px-8">
          <div className="mx-auto mb-10 max-w-6xl">
            <div className="mb-10 glow-line" aria-hidden />
            <p className="label text-[11px] text-lilac">Registro</p>
            <h2 className="mt-4 font-display text-[clamp(2rem,6vw,3.5rem)] font-black uppercase leading-none">
              Aparta tu <span className="text-gradient">lugar</span>
            </h2>
            <p className="mt-4 max-w-xl text-mute">
              Llena tus datos, elige si pagas solo tu lugar o el de tu pareja también, y paga con tarjeta. Menos de un minuto.
            </p>
          </div>
          <RegistroForm />
        </section>

        {/* Reglas */}
        <section className="px-4 pb-24 sm:px-8">
          <div className="mx-auto max-w-6xl rounded-3xl border border-line bg-surface/60 p-6 dot-grid sm:p-10">
            <p className="label text-[11px] text-lilac">Lo que necesitas saber</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {reglas.map((r, i) => (
                <li key={r} className="flex gap-4 rounded-2xl bg-void/70 p-4">
                  <span className="font-display text-sm font-bold text-purple">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-sm leading-relaxed text-snow/90">{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 pb-28 pt-14 sm:px-8 lg:pb-14">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <Logo size={96} />
          <div>
            <p className="font-display text-sm font-bold uppercase tracking-[0.2em]">Fadex Labs</p>
            <p className="mt-1 text-sm text-mute">{brand.signature}</p>
          </div>
          <p className="text-xs text-mute sm:ml-auto">© 2026 Fadex Labs · Chihuahua, México</p>
        </div>
      </footer>
    </CupoProvider>
  );
}
