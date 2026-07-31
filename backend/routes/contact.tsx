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
      return ctx.render({ error: "Please fill in all required fields." });
    }

    // Log inquiry to console (extend with email/DB integration later)
    console.log(`
📬 New Contact Inquiry
───────────────────────
Name:    ${name}
Email:   ${email}
Subject: ${subject || "General Inquiry"}
Message: ${message}
───────────────────────
    `);

    return ctx.render({ success: true });
  },
};

export default function Contact({ data }: PageProps<ContactData>) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen bg-background pb-20 overflow-hidden">
        {/* Background glow */}
        <div class="absolute bottom-0 left-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none -translate-x-1/2 translate-y-1/2" />

        <div class="relative z-10 pt-32">
          {/* Header */}
          <ScrollReveal
            animation="slide-up"
            class="text-center space-y-8 mb-20 max-w-4xl mx-auto"
          >
            <h1 class="text-4xl md:text-5xl font-serif font-black text-foreground tracking-tight leading-[1.1]">
              Reach the team that keeps agreements moving.
            </h1>
            <h3 class="text-lg md:text-xl font-serif text-muted-foreground font-medium max-w-2xl mx-auto">
              Tell us what you need and we’ll connect you with the right team
              for pilots, deployment, or support.
            </h3>

            <div class="mt-4 grid gap-3 sm:grid-cols-3 text-left">
              <div class="rounded-[1.75rem] border border-border/20 bg-background/70 p-5 shadow-sm">
                <p class="text-xs uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Fast response
                </p>
                <p class="font-semibold text-foreground">
                  We reply within one business day.
                </p>
              </div>
              <div class="rounded-[1.75rem] border border-border/20 bg-background/70 p-5 shadow-sm">
                <p class="text-xs uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Trusted partners
                </p>
                <p class="font-semibold text-foreground">
                  We work with government, enterprise, and NGOs.
                </p>
              </div>
              <div class="rounded-[1.75rem] border border-border/20 bg-background/70 p-5 shadow-sm">
                <p class="text-xs uppercase tracking-[0.28em] text-muted-foreground mb-2">
                  Clear next step
                </p>
                <p class="font-semibold text-foreground">
                  We match you with the right solution path.
                </p>
              </div>
            </div>
          </ScrollReveal>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Left: Contact Info */}
            <ScrollReveal animation="slide-right" class="space-y-10">
              <div class="glass-card p-10 space-y-6">
                <h2 class="text-2xl font-serif font-black uppercase tracking-wide text-foreground">
                  Enterprise Deployment
                </h2>
                <p class="text-muted-foreground font-bold leading-relaxed">
                  Planning a rollout across your team? We help government,
                  corporate, and NGO partners move from contract filing to
                  active agreement management.
                </p>
                <a
                  href="mailto:sales@mou-guru.co.ke"
                  class="inline-flex items-center gap-3 text-primary font-bold hover:underline"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  sales@mou-guru.co.ke
                </a>
              </div>

              <div class="glass-card p-10 space-y-6">
                <h2 class="text-2xl font-serif font-black uppercase tracking-wide text-foreground">
                  Support & Services
                </h2>
                <p class="text-muted-foreground font-bold leading-relaxed">
                  Need setup help, system tuning, or follow-up support? Our team
                  is ready to keep your agreement engine running smoothly.
                </p>
                <a
                  href="mailto:support@mou-guru.co.ke"
                  class="inline-flex items-center gap-3 text-primary font-bold hover:underline"
                >
                  <svg
                    class="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  support@mou-guru.co.ke
                </a>
              </div>
            </ScrollReveal>

            {/* Right: Contact Form */}
            <ScrollReveal
              animation="slide-left"
              class="glass-card p-12 border border-primary/20 bg-primary/5 shadow-2xl relative overflow-hidden"
            >
              <div class="absolute inset-0 bg-primary/5 blur-3xl rounded-[3rem] pointer-events-none" />
              <div class="absolute -top-16 right-12 h-40 w-40 rounded-full bg-accent/10 blur-3xl animate-float" />
              <div class="relative z-10">
                {data.success
                  ? (
                    <div class="flex flex-col items-center justify-center text-center space-y-6 py-12">
                      <div class="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                        <svg
                          class="w-10 h-10 text-primary"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      </div>
                      <h3 class="text-2xl font-serif font-black text-foreground">
                        Message Received
                      </h3>
                      <p class="text-muted-foreground font-bold">
                        Our protocol intelligence team will be in touch with you
                        shortly.
                      </p>
                      <a
                        href="/"
                        class="btn-outline rounded-full px-8 py-3 text-sm mt-4"
                      >
                        Back to Home
                      </a>
                    </div>
                  )
                  : (
                    <form method="POST" class="space-y-6">
                      <div class="rounded-3xl bg-background/80 border border-border/10 p-4 text-sm text-muted-foreground">
                        Fields marked with * are required.
                      </div>
                      {data.error && (
                        <div class="bg-red-500/10 border border-red-500/30 text-red-500 rounded-xl px-4 py-3 text-sm font-bold">
                          {data.error}
                        </div>
                      )}

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div class="space-y-2">
                          <label
                            class="text-xs font-bold uppercase tracking-widest text-muted-foreground"
                            htmlFor="name"
                          >
                            Full Name *
                          </label>
                          <input
                            id="name"
                            name="name"
                            type="text"
                            required
                            class="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                            placeholder="Jane Doe"
                          />
                        </div>
                        <div class="space-y-2">
                          <label
                            class="text-xs font-bold uppercase tracking-widest text-muted-foreground"
                            htmlFor="email"
                          >
                            Email Address *
                          </label>
                          <input
                            id="email"
                            name="email"
                            type="email"
                            required
                            class="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                            placeholder="enterprise@example.com"
                          />
                        </div>
                      </div>

                      <div class="space-y-2">
                        <label
                          class="text-xs font-bold uppercase tracking-widest text-muted-foreground"
                          htmlFor="subject"
                        >
                          Subject
                        </label>
                        <input
                          id="subject"
                          name="subject"
                          type="text"
                          class="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-inner"
                          placeholder="Enterprise Partnership Inquiry"
                        />
                      </div>

                      <div class="space-y-2">
                        <label
                          class="text-xs font-bold uppercase tracking-widest text-muted-foreground"
                          htmlFor="message"
                        >
                          Message *
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          required
                          rows={5}
                          class="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none shadow-inner"
                          placeholder="Tell us about your organisation and what you're looking to achieve..."
                        />
                      </div>

                      <button
                        type="submit"
                        class="btn rounded-full w-full py-4 mt-4 shadow-lg shadow-primary/20"
                      >
                        Send Message
                      </button>
                    </form>
                  )}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
