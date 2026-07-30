import { PageProps } from "$fresh/server.ts";
import AppLayout from "../islands/AppLayout.tsx";

export default function RemindersPage({ state }: PageProps) {
  const user = state.user as { name: string; role: string } | undefined;

  return (
    <AppLayout user={user} active="reminders">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />

        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <h1 class="text-2xl sm:text-3xl md:text-4xl font-serif font-black tracking-tight mb-3">
                  Reminders & Obligations
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Track all upcoming deadlines and automated alerts across your
                  organization.
                </p>
              </div>
            </div>
          </header>

          <div
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in"
            style={{ animationDelay: "100ms" }}
          >
            {/* Empty state for now since this is a new global view */}
            <div class="col-span-full py-20 flex flex-col items-center justify-center border border-dashed border-border/50 rounded-[2.5rem] bg-background/30 backdrop-blur-md">
              <div class="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl mb-4 border border-primary/20">
                🔔
              </div>
              <h3 class="text-xl font-bold mb-2">No Upcoming Reminders</h3>
              <p class="text-muted-foreground text-center max-w-md">
                You're all caught up! Create reminders directly from any MOU's
                detail page.
              </p>
              <a
                href="/mou"
                class="mt-6 px-6 py-2.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-bold uppercase tracking-wider text-xs"
              >
                Browse Agreements
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
