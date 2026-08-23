import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";
import ScrollReveal from "../islands/ScrollReveal.tsx";

type ContactData = {
  success?: boolean;
  error?: string;
};

export const handler: Handlers<ContactData> = {
  GET(_, ctx) {
    return ctx.render({});
  },

  async POST(req, ctx) {
    const form = await req.formData();
    const name = form.get("name")?.toString().trim();
    const email = form.get("email")?.toString().trim();
    const subject = form.get("subject")?.toString().trim();
    const message = form.get("message")?.toString().trim();

    if (!name || !email || !message) {
      return ctx.render({
        error: "Please fill in your name, email, and message.",
      });
    }

    console.log(`
[MOU-GURU CONTACT]
Name:    ${name}
Email:   ${email}
Re:      ${subject || "General Inquiry"}
Message: ${message}
─────────────────────────────────
    `);

    return ctx.render({ success: true });
  },
};

export default function Contact({ data }: PageProps<ContactData>) {
  return (
    <PublicLayout showFooter={false}>
      <div class="bg-background text-foreground">
        {/* ── SECTION 1 · HERO ── */}
        <section class="pt-20 pb-12">
          <ScrollReveal animation="slide-up">
            <div class="grid lg:grid-cols-2 gap-12 items-end">
              <div class="space-y-6">
                <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-[0.22em]">
                  <span class="relative flex h-2 w-2">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  Team available · Response within 24h
                </div>
                <h1 class="type-hero font-serif font-black text-foreground max-w-4xl leading-[1.1]">
                  Let's talk about your{" "}
                  <span class="text-primary">next agreement.</span>
                </h1>
              </div>
              <div class="space-y-4 lg:pb-4">
                <p class="type-lead text-muted-foreground">
                  Whether you're managing a government procurement, a
                  multi-party JV, or a single high-stakes MOU — if the agreement
                  matters, we want to hear about it.
                </p>
                <p class="type-body text-muted-foreground">
                  This isn't a generic support form. It goes directly to the
                  people who actually build and deploy the platform.
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* ── SECTION 2 · REASONS ── */}
        <section class="py-10 border-t border-border/15">
          <ScrollReveal animation="fade-in">
            <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground font-bold mb-8">
              Common reasons people reach out
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  icon: "🚀",
                  label: "Deploy a pilot",
                  sub: "Run your first MOU through the platform in days.",
                },
                {
                  icon: "🔗",
                  label: "Custom integration",
                  sub: "Connect MOU-Guru to your existing systems.",
                },
                {
                  icon: "🏛️",
                  label: "Institutional onboarding",
                  sub: "Set up a full team, with roles and permissions.",
                },
                {
                  icon: "💬",
                  label: "Just a question",
                  sub: "We answer honestly. No sales script.",
                },
              ].map((r) => (
                <div
                  key={r.label}
                  class="rounded-[1.75rem] border border-border/25 bg-background/60 p-5 hover:border-primary/30 hover:bg-background/80 transition-all duration-300"
                >
                  <p class="text-2xl mb-3">{r.icon}</p>
                  <p class="font-serif font-black text-foreground text-sm mb-1.5">
                    {r.label}
                  </p>
                  <p class="text-[11px] text-muted-foreground leading-relaxed">
                    {r.sub}
                  </p>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </section>

        {/* ── SECTION 3 · FORM + SIDEBAR ── */}
        <section class="py-12 border-t border-border/15">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT SIDEBAR — col-span-4 */}
            <div class="lg:col-span-4">
              <ScrollReveal animation="slide-right">
                <div class="rounded-[2.5rem] border border-border/25 bg-background/50 backdrop-blur-xl p-8 space-y-8">
                  <div>
                    <p class="text-xs uppercase tracking-[0.3em] text-primary font-bold mb-4">
                      What to expect
                    </p>
                    <div class="space-y-5">
                      {[
                        {
                          step: "01",
                          title: "We read it properly",
                          body:
                            "Not a ticket system. A real person reads what you send.",
                        },
                        {
                          step: "02",
                          title: "We reply within 24 hours",
                          body:
                            "Usually faster. Always with a specific response, not a template.",
                        },
                        {
                          step: "03",
                          title: "We match your context",
                          body:
                            "If you mention a sector, we come prepared with how others in that sector are using the platform.",
                        },
                      ].map((item) => (
                        <div key={item.step} class="flex gap-4">
                          <div class="w-8 h-8 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-center text-[10px] font-black text-primary shrink-0 mt-0.5">
                            {item.step}
                          </div>
                          <div>
                            <p class="text-sm font-bold text-foreground mb-1">
                              {item.title}
                            </p>
                            <p class="text-xs text-muted-foreground leading-relaxed">
                              {item.body}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div class="pt-4 border-t border-border/15 space-y-3">
                    <p class="text-xs uppercase tracking-[0.25em] text-muted-foreground font-bold">
                      Also reachable via
                    </p>
                    <a
                      href="mailto:hello@mouguru.com"
                      class="flex items-center gap-3 text-sm text-foreground hover:text-primary transition-colors group"
                    >
                      <div class="w-8 h-8 rounded-lg border border-border/30 bg-background/60 flex items-center justify-center group-hover:border-primary/30 transition-colors">
                        <svg
                          class="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>
                      <span class="font-medium">hello@mouguru.com</span>
                    </a>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* RIGHT FORM — col-span-8 */}
            <div class="lg:col-span-8">
              <ScrollReveal animation="slide-left">
                <div class="rounded-[2.5rem] border border-primary/20 bg-background/50 backdrop-blur-xl shadow-[0_0_60px_-20px_rgba(var(--primary),0.2)] overflow-hidden">
                  {/* Titlebar */}
                  <div class="h-12 border-b border-border/15 bg-background/40 flex items-center px-6 gap-2">
                    <div class="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                    <div class="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                    <div class="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                    <span class="ml-3 text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                      New message to MOU-Guru team
                    </span>
                  </div>

                  {/* Body */}
                  <div class="p-8 sm:p-10">
                    {data?.success
                      ? (
                        <div class="min-h-[400px] flex flex-col items-center justify-center text-center space-y-6">
                          <div class="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                            <svg
                              class="w-9 h-9 text-emerald-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </div>
                          <div class="space-y-3">
                            <h2 class="type-h2 font-serif font-black text-foreground">
                              Message received.
                            </h2>
                            <p class="type-body text-muted-foreground max-w-xl">
                              We'll read it properly and come back to you within
                              24 hours — with a real response, not a template.
                            </p>
                          </div>
                          <a
                            href="/"
                            class="inline-flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all"
                          >
                            ← Back to the platform
                          </a>
                        </div>
                      )
                      : (
                        <form method="POST" class="space-y-6">
                          {data?.error && (
                            <div class="rounded-xl bg-rose-500/10 border border-rose-500/20 p-4 text-rose-500 text-sm font-bold flex items-center gap-3">
                              <svg
                                class="w-4 h-4 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                />
                              </svg>
                              {data.error}
                            </div>
                          )}

                          <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div class="space-y-2">
                              <label
                                for="name"
                                class="block text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground"
                              >
                                Your name *
                              </label>
                              <input
                                type="text"
                                id="name"
                                name="name"
                                required
                                placeholder="Full name"
                                class="w-full rounded-xl border border-border/25 bg-background/60 px-4 py-3.5 text-sm text-foreground outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/15 placeholder:text-muted-foreground/40"
                              />
                            </div>
                            <div class="space-y-2">
                              <label
                                for="email"
                                class="block text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground"
                              >
                                Email address *
                              </label>
                              <input
                                type="email"
                                id="email"
                                name="email"
                                required
                                placeholder="your@organization.com"
                                class="w-full rounded-xl border border-border/25 bg-background/60 px-4 py-3.5 text-sm text-foreground outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/15 placeholder:text-muted-foreground/40"
                              />
                            </div>
                          </div>

                          <div class="space-y-2">
                            <label
                              for="subject"
                              class="block text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground"
                            >
                              What's it about?
                            </label>
                            <input
                              type="text"
                              id="subject"
                              name="subject"
                              placeholder="e.g. Pilot deployment, integration question, pricing..."
                              class="w-full rounded-xl border border-border/25 bg-background/60 px-4 py-3.5 text-sm text-foreground outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/15 placeholder:text-muted-foreground/40"
                            />
                          </div>

                          <div class="space-y-2">
                            <label
                              for="message"
                              class="block text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground"
                            >
                              Your message *
                            </label>
                            <textarea
                              id="message"
                              name="message"
                              required
                              rows={5}
                              placeholder="Tell us about your agreement challenge, your team, or what you'd like to explore. The more context, the better our reply."
                              class="w-full resize-none rounded-xl border border-border/25 bg-background/60 px-4 py-3.5 text-sm text-foreground outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/15 placeholder:text-muted-foreground/40 leading-7"
                            />
                          </div>

                          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
                            <p class="text-[11px] text-muted-foreground/60 max-w-lg leading-relaxed">
                              No spam. No marketing list. Just a real
                              conversation about your agreement workflow.
                            </p>
                            <button
                              type="submit"
                              class="btn rounded-xl px-8 py-4 text-sm font-bold shadow-[0_0_30px_rgba(var(--primary),0.3)] hover:scale-[1.02] transition-transform duration-200 shrink-0 group flex items-center gap-2"
                            >
                              Send message
                              <svg
                                class="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2.5"
                                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                                />
                              </svg>
                            </button>
                          </div>
                        </form>
                      )}
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* ── SECTION 4 · CLOSING QUOTE ── */}
        <section class="py-20 border-t border-border/15 text-center space-y-4">
          <ScrollReveal animation="fade-in">
            <p class="type-display font-serif font-black text-foreground/20">
              "
            </p>
            <p class="type-h2 font-serif font-black text-foreground max-w-4xl mx-auto">
              The right conversation, at the right time, changes what an
              agreement is capable of.
            </p>
            <p class="text-sm text-muted-foreground mt-4">
              — MOU-Guru team
            </p>
          </ScrollReveal>
        </section>
      </div>
    </PublicLayout>
  );
}
