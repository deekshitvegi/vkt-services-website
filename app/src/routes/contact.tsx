import { createFileRoute } from "@tanstack/react-router";
import { Reveal } from "../components/vkt/scroll-effects";
import { PageShell, PageHero } from "../components/vkt/page-shell";
import { ContactForm } from "../components/vkt/contact-form";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact | VKT Services" },
      {
        name: "description",
        content:
          "Contact VKT Services in Secunderabad: +91 99891 06669, vktechn@gmail.com. 4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026.",
      },
    ],
  }),
  component: Contact,
});

const CHANNELS = [
  {
    label: "Call us",
    value: "+91 99891 06669",
    href: "tel:+919989106669",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 2z" />
      </svg>
    ),
  },
  {
    label: "Email us",
    value: "vktechn@gmail.com",
    href: "mailto:vktechn@gmail.com",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M4 7l8 6 8-6" />
      </svg>
    ),
  },
  {
    label: "Visit us",
    value: "4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026",
    href: "https://maps.google.com/?q=4-14-59,+Samrat+Colony,+West+Marredpally,+Secunderabad,+Telangana+500026",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
      >
        <path d="M17.7 16.7L13.4 20.9a2 2 0 0 1-2.8 0l-4.3-4.2a8 8 0 1 1 11.4 0z" />
        <circle cx="12" cy="11" r="3" />
      </svg>
    ),
  },
];

function Contact() {
  return (
    <PageShell>
      <PageHero label="CONTACT" title="Get on the line with us">
        Whether you need a quote, a site survey or support for existing equipment, our team in
        Secunderabad is ready to help.
      </PageHero>

      {/* contact channels */}
      <section className="relative mx-auto max-w-6xl px-6 py-10">
        <Reveal className="grid gap-5 md:grid-cols-3" stagger={0.1}>
          {CHANNELS.map((c) => (
            <a
              data-reveal
              key={c.label}
              href={c.href}
              target={c.href.startsWith("http") ? "_blank" : undefined}
              rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
              className="glass glass-glow group h-full p-6 transition-transform duration-200 hover:scale-[1.02]"
            >
              {/* items-start keeps every card's icon pinned to the top row so
                  the three icons align across cards even when the address
                  wraps to multiple lines */}
              <div className="flex items-start gap-3.5">
                <span
                  className="glass flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{ color: "var(--vkt-eyebrow)" }}
                >
                  {c.icon}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p
                    className="text-[12px] font-medium tracking-wide uppercase"
                    style={{ color: "var(--vkt-text-faint)" }}
                  >
                    {c.label}
                  </p>
                  <p className="mt-1 text-[14.5px] leading-snug font-semibold">{c.value}</p>
                </div>
              </div>
            </a>
          ))}
        </Reveal>
      </section>

      {/* form + map */}
      <section className="relative mx-auto max-w-6xl px-6 py-10 pb-20">
        <div className="grid gap-8 lg:grid-cols-2">
          <Reveal>
            <div data-reveal>
              <ContactForm />
            </div>
          </Reveal>

          <Reveal>
            <div
              data-reveal
              className="glass glass-glow overflow-hidden p-2"
              style={{ minHeight: 420 }}
            >
              <iframe
                src="https://www.google.com/maps?q=Samrat+Colony,+West+Marredpally,+Secunderabad,+Telangana+500026&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, minHeight: 404, borderRadius: 20 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="VKT Services location — Samrat Colony, West Marredpally, Secunderabad"
              />
            </div>
          </Reveal>
        </div>

        {/* hours */}
        <Reveal className="mt-8">
          <div
            data-reveal
            className="glass flex flex-wrap items-center justify-center gap-x-10 gap-y-3 p-5 text-center"
          >
            <p className="text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              <span className="font-semibold" style={{ color: "var(--vkt-text)" }}>
                Business hours:
              </span>{" "}
              Monday to Saturday, 10:00 AM – 7:00 PM IST
            </p>
            <p className="text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              <span className="font-semibold" style={{ color: "var(--vkt-text)" }}>
                Response time:
              </span>{" "}
              Within one business day
            </p>
          </div>
        </Reveal>
      </section>
    </PageShell>
  );
}
