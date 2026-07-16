import { Handlers, PageProps } from "$fresh/server.ts";
import PublicLayout from "../components/PublicLayout.tsx";

export const handler: Handlers = {
  GET(_, ctx) {
    return ctx.render();
  },
};

export default function Solutions(_props: PageProps) {
  return (
    <PublicLayout>
      <div class="relative min-h-screen bg-background pb-20">
        {/* Background glow */}
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
        
        <div class="relative z-10 max-w-6xl mx-auto px-8 pt-32">
          {/* Header */}
          <div class="text-center space-y-6 mb-24">
            <h1 class="text-5xl md:text-7xl font-serif font-black text-foreground tracking-tighter">
              Solutions & Services
            </h1>
            <h3 class="text-xl md:text-2xl font-serif text-primary italic max-w-2xl mx-auto">
              Tailored Protocol Intelligence for High-Stakes Environments
            </h3>
          </div>

          {/* Solution Tiers */}
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Government & Cross-Border Mandates */}
            <div class="glass-card p-10 hover:-translate-y-2 transition-transform duration-500 flex flex-col items-start text-left">
              <div class="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-8">
                <svg class="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 class="text-2xl font-serif font-black uppercase tracking-wide mb-4 text-foreground">
                Government & Cross-Border Mandates
              </h3>
              <p class="text-sm font-bold leading-relaxed text-muted-foreground">
                Diplomatic and inter-governmental MOUs often span decades and involve complex, multi-agency deliverables. MOU-Guru ensures that diplomatic promises are actively monitored, providing real-time alerts to designated officials before critical international deadlines are missed.
              </p>
            </div>

            {/* B2B Enterprise Supply Chains */}
            <div class="glass-card p-10 hover:-translate-y-2 transition-transform duration-500 flex flex-col items-start text-left border border-primary/20 bg-primary/5">
              <div class="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center mb-8">
                <svg class="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <h3 class="text-2xl font-serif font-black uppercase tracking-wide mb-4 text-foreground">
                B2B Enterprise Supply Chains
              </h3>
              <p class="text-sm font-bold leading-relaxed text-muted-foreground">
                In enterprise supply chains, a missed vendor deliverable can cause cascading failures. Our autonomous engine tracks every service level agreement (SLA), automatically calculates penalty windows, and drafts compliance warnings without requiring your legal team to intervene.
              </p>
            </div>

            {/* NGO & Grant Management */}
            <div class="glass-card p-10 hover:-translate-y-2 transition-transform duration-500 flex flex-col items-start text-left">
              <div class="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-8">
                <svg class="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 class="text-2xl font-serif font-black uppercase tracking-wide mb-4 text-foreground">
                NGO & Grant Management
              </h3>
              <p class="text-sm font-bold leading-relaxed text-muted-foreground">
                Grant disbursements are heavily tied to performance milestones. MOU-Guru ingests grant agreements and autonomously tracks the recipient's reporting obligations, ensuring complete cryptographic transparency for institutional donors.
              </p>
            </div>
            
          </div>
          
          <div class="mt-20 glass-card p-10 flex flex-col md:flex-row items-center justify-between gap-8 border border-primary/20 bg-primary/5">
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-primary">Next Step</span>
              <h3 class="text-2xl font-serif font-black mt-2 text-foreground">Not sure which solution fits your needs?</h3>
              <p class="text-muted-foreground font-bold mt-2 text-sm">Our team will assess your agreement portfolio and recommend the right deployment.</p>
            </div>
            <a href="/contact" class="btn rounded-full px-10 py-4 shrink-0">
              Talk to an Expert &rarr;
            </a>
          </div>

        </div>
      </div>
    </PublicLayout>
  );
}
