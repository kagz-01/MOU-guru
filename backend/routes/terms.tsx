import { PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";

const SECTIONS = [
  {
    n: "1",
    title: "Introduction",
    body:
      `These Terms apply to the use of MOU-Guru, including all web and mobile platforms and connected services. By using MOU-Guru, you agree to these Terms in full. If you do not agree, you must not access or use the platform.`,
  },
  {
    n: "2",
    title: "Definitions",
    items: [
      {
        term: "Client / Tenant",
        def:
          "Any company or institution that subscribes to or uses MOU-Guru services.",
      },
      {
        term: "User",
        def: "Any individual authorized by the Client to access the platform.",
      },
      {
        term: "Service",
        def:
          "The MOU-Guru platform and all related modules for digital agreements and protocol management.",
      },
      { term: "Provider", def: "The entity licensing and operating MOU-Guru." },
      {
        term: "Agreement / MOU",
        def:
          "Any digital agreement drafted, negotiated, executed, or monitored through the platform.",
      },
    ],
  },
  {
    n: "3",
    title: "Client Onboarding & Responsibilities",
    body:
      `Upon onboarding, Clients must complete the platform setup process including organizational structure, user permissions, and agreement templates. Clients are fully responsible for the accuracy, legality, and currency of all data entered into MOU-Guru — including legal documents, digital signatures, and organizational details. The Provider is not liable for errors arising from inaccurate Client data.`,
  },
  {
    n: "4",
    title: "Information Collection & Use",
    body:
      `When you register, we collect personal information including your name, email address, institutional details, and contact information. This data is used exclusively to: (a) provide access to our services, (b) manage your registered account, (c) ensure seamless platform access, and (d) deliver compliance communications. We do not sell your data to third parties.`,
  },
  {
    n: "5",
    title: "Service Access & Availability",
    body:
      `The platform is supported on modern browsers (Chrome, Edge, Firefox, Safari). Stable internet connectivity is required. Access management and user role configuration are the Client's responsibility. Scheduled maintenance may cause temporary service unavailability — Clients will be notified in advance where possible. We target 99.5% uptime but do not guarantee uninterrupted service.`,
  },
  {
    n: "6",
    title: "Data Ownership & Client Rights",
    body:
      `All business data and digital agreements entered into MOU-Guru by the Client remain the Client's property. The Provider acts only as a data processor following Client instructions. Clients may export their data at any time. The platform must not be used to process or store data in breach of any applicable law or regulation.`,
  },
  {
    n: "7",
    title: "AI-Driven Features",
    body:
      `MOU-Guru may incorporate AI-driven features to enhance document analysis, clause parsing, and protocol intelligence. These tools are designed to improve productivity and surface insights. However, Clients remain fully responsible for verifying the accuracy, completeness, and legal appropriateness of all outputs before final validation, submission, or signature. AI outputs are advisory, not authoritative.`,
  },
  {
    n: "8",
    title: "Data Protection & Security",
    body:
      `We act as the Data Processor. The Client is the Data Controller. Data is encrypted in transit (TLS 1.3) and at rest (AES-256). We maintain robust security controls including: role-based access control, two-factor authentication, and immutable audit trails. In the event of a data breach affecting Client data, we will notify affected Clients within 72 hours of becoming aware.`,
  },
  {
    n: "9",
    title: "Cryptographic Anchoring",
    body:
      `MOU-Guru optionally anchors executed agreements to a public blockchain (Polygon Amoy) as an immutable proof of execution. This feature creates a tamper-evident hash record. The Provider makes no warranties regarding the legal enforceability of blockchain anchoring in any specific jurisdiction — Clients should seek independent legal advice on this matter.`,
  },
  {
    n: "10",
    title: "Limitation of Liability",
    body:
      `To the maximum extent permitted by law, the Provider shall not be liable for indirect, incidental, special, or consequential damages, including but not limited to data loss, business interruption, loss of revenue, or reputational damage arising from the use of MOU-Guru. The Provider's total cumulative liability shall not exceed the fees paid by the Client in the three months preceding the claim.`,
  },
  {
    n: "11",
    title: "Termination",
    body:
      `Either party may terminate the service agreement with 30 days written notice. Upon termination, Client data will be available for export for a period of 30 days, after which it will be securely deleted. The Provider reserves the right to immediately suspend access in cases of material breach of these Terms.`,
  },
  {
    n: "12",
    title: "Changes to These Terms",
    body:
      `We may update these Terms periodically. Clients will be notified of material changes via email and an in-platform notice at least 14 days before changes take effect. Continued use of the platform after that date constitutes acceptance of the updated Terms.`,
  },
];

export default function Terms(_props: PageProps) {
  return (
    <PublicLayout showFooter={false}>
      <div class="bg-background text-foreground">
        {/* ── HEADER ── */}
        <section class="pt-16 pb-12 border-b border-border/20">
          <ScrollReveal animation="slide-up">
            <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div class="space-y-4">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/30 bg-background/60 text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
                  Legal
                </div>
                <h1 class="text-5xl sm:text-6xl font-serif font-black leading-[1.02] tracking-tight text-foreground">
                  Terms &<br />Conditions
                </h1>
                <p class="text-base text-muted-foreground max-w-xl leading-7">
                  These are the rules that govern how MOU-Guru works for you.
                  We've written them to be as clear as possible — not to hide
                  things, but to make your obligations and ours easy to
                  understand.
                </p>
              </div>
              <div class="space-y-2 lg:text-right shrink-0">
                <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground font-bold">
                  Last updated
                </p>
                <p class="text-lg font-black text-foreground">July 2026</p>
                <a
                  href="/signup"
                  class="inline-flex items-center gap-2 mt-3 text-primary text-sm font-bold hover:underline"
                >
                  ← Back to registration
                </a>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ── QUICK SUMMARY (TL;DR) ── */}
        <section class="py-12 border-b border-border/15">
          <ScrollReveal animation="fade-in">
            <div class="rounded-[2rem] border border-primary/20 bg-primary/5 p-8">
              <p class="text-[10px] uppercase tracking-[0.35em] text-primary font-bold mb-4">
                TL;DR — The short version
              </p>
              <div class="grid sm:grid-cols-3 gap-5">
                {[
                  {
                    icon: "🔐",
                    t: "Your data is yours",
                    b: "We process it, you own it. You can export or delete it at any time.",
                  },
                  {
                    icon: "🤖",
                    t: "AI is advisory",
                    b: "AI features surface insights. You remain legally responsible for final decisions.",
                  },
                  {
                    icon: "📋",
                    t: "We play fair",
                    b: "14 days notice before any material change to these terms. No surprises.",
                  },
                ].map((item) => (
                  <div key={item.t} class="flex items-start gap-3">
                    <span class="text-2xl shrink-0">{item.icon}</span>
                    <div>
                      <p class="font-bold text-foreground text-sm mb-1">
                        {item.t}
                      </p>
                      <p class="text-xs text-muted-foreground leading-relaxed">
                        {item.b}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ── SECTIONS ── */}
        <section class="py-12">
          <div class="grid lg:grid-cols-[200px_1fr] gap-10 items-start">
            {/* Sticky nav — desktop only */}
            <div class="hidden lg:block lg:sticky lg:top-28 space-y-1.5">
              <p class="text-[9px] uppercase tracking-[0.35em] text-muted-foreground font-bold mb-4">
                Sections
              </p>
              {SECTIONS.map((s) => (
                <a
                  key={s.n}
                  href={`#section-${s.n}`}
                  class="flex items-center gap-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors group py-0.5"
                >
                  <span class="w-5 h-5 rounded-md border border-border/30 bg-background/60 flex items-center justify-center text-[9px] font-black text-muted-foreground group-hover:border-primary/30 group-hover:text-primary transition-colors shrink-0">
                    {s.n}
                  </span>
                  <span class="leading-tight">{s.title}</span>
                </a>
              ))}
            </div>

            {/* Content */}
            <div class="space-y-10">
              {SECTIONS.map((section, i) => (
                <ScrollReveal
                  key={section.n}
                  animation="fade-in"
                  delay={i * 30}
                >
                  <div
                    id={`section-${section.n}`}
                    class="rounded-[2rem] border border-border/20 bg-background/50 p-7 space-y-4 hover:border-border/40 transition-colors duration-300"
                  >
                    <div class="flex items-start gap-4">
                      <div class="w-9 h-9 rounded-xl border border-primary/25 bg-primary/8 flex items-center justify-center text-xs font-black text-primary shrink-0 mt-0.5">
                        {section.n}
                      </div>
                      <h2 class="text-xl font-serif font-black text-foreground leading-tight pt-1">
                        {section.title}
                      </h2>
                    </div>

                    {section.body && (
                      <p class="text-sm text-muted-foreground leading-7 pl-13">
                        {section.body}
                      </p>
                    )}

                    {section.items && (
                      <div class="space-y-2.5 pl-13">
                        {section.items.map((item) => (
                          <div key={item.term} class="flex items-start gap-3">
                            <div class="w-1.5 h-1.5 rounded-full bg-primary/40 shrink-0 mt-2" />
                            <p class="text-sm text-muted-foreground leading-relaxed">
                              <span class="font-bold text-foreground">
                                {item.term}:
                              </span>{" "}
                              {item.def}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── FOOTER CTA ── */}
        <section class="py-16 border-t border-border/20 text-center space-y-6">
          <ScrollReveal animation="slide-up">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
              Questions about these terms?
            </p>
            <h2 class="text-3xl font-serif font-black text-foreground">
              We're happy to clarify anything.
            </h2>
            <p class="text-base text-muted-foreground max-w-md mx-auto leading-7">
              If any part of these terms is unclear or you'd like to discuss
              specific provisions for your organization, reach out to us
              directly.
            </p>
            <div class="flex flex-col sm:flex-row justify-center gap-4 mt-4">
              <a
                href="/contact"
                class="btn rounded-full px-10 py-3.5 text-sm font-bold hover:scale-105 transition-transform duration-200"
              >
                Contact the team
              </a>
              <a
                href="/signup"
                class="btn-outline rounded-full px-10 py-3.5 text-sm font-bold hover:bg-background/80 transition-all"
              >
                Back to registration
              </a>
            </div>
          </ScrollReveal>
        </section>
      </div>
    </PublicLayout>
  );
}
