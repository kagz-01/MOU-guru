import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import {
  getSettingsByCategory,
  upsertSettingsBulk,
} from "../../../database/models/tenant_setting.ts";

interface IntegrationStatus {
  provider: string;
  connected: boolean;
  lastTested?: string;
}

interface IntegrationsData {
  user: { name: string; role: string } | undefined;
  emailStatus: IntegrationStatus;
  smsStatus: IntegrationStatus;
  whatsappStatus: IntegrationStatus;
  aiProvider: string;
  aiFeatures: {
    synthesis: boolean;
    riskAnalysis: boolean;
    obligationExtraction: boolean;
    semanticSearch: boolean;
  };
  success?: boolean;
}

export const handler: Handlers<IntegrationsData> = {
  async GET(_req, ctx) {
    const user = ctx.state.user as {
      name: string;
      role: string;
      tenant_id: string;
    } | undefined;
    if (!user?.tenant_id) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const hasResendKey = !!Deno.env.get("RESEND_API_KEY");
    const hasAtKey = !!Deno.env.get("AT_API_KEY");
    const hasWhatsApp = !!Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
    const hasGemini = !!Deno.env.get("GEMINI_API_KEY");

    const stored = await getSettingsByCategory(user.tenant_id, "integrations");

    return ctx.render({
      user,
      emailStatus: { provider: "Resend", connected: hasResendKey },
      smsStatus: { provider: "Africa's Talking", connected: hasAtKey },
      whatsappStatus: {
        provider: "WhatsApp Business API",
        connected: hasWhatsApp,
      },
      aiProvider: (stored.aiProvider as string) ||
        (hasGemini ? "gemini" : "ollama"),
      aiFeatures: {
        synthesis: (stored.aiSynthesis as boolean) ?? true,
        riskAnalysis: (stored.aiRiskAnalysis as boolean) ?? true,
        obligationExtraction: (stored.aiObligationExtraction as boolean) ??
          true,
        semanticSearch: (stored.aiSemanticSearch as boolean) ?? true,
      },
    });
  },

  async POST(req, ctx) {
    const user = ctx.state.user as {
      name: string;
      role: string;
      tenant_id: string;
    } | undefined;
    if (!user?.tenant_id) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const form = await req.formData();
    const settings: Record<string, unknown> = {
      aiProvider: form.get("aiProvider")?.toString() || "gemini",
      aiSynthesis: form.get("aiSynthesis") === "on",
      aiRiskAnalysis: form.get("aiRiskAnalysis") === "on",
      aiObligationExtraction: form.get("aiObligationExtraction") === "on",
      aiSemanticSearch: form.get("aiSemanticSearch") === "on",
    };

    await upsertSettingsBulk(user.tenant_id, "integrations", settings);

    return ctx.render({
      user,
      emailStatus: {
        provider: "Resend",
        connected: !!Deno.env.get("RESEND_API_KEY"),
      },
      smsStatus: {
        provider: "Africa's Talking",
        connected: !!Deno.env.get("AT_API_KEY"),
      },
      whatsappStatus: {
        provider: "WhatsApp Business API",
        connected: !!Deno.env.get("WHATSAPP_PHONE_NUMBER_ID"),
      },
      aiProvider: settings.aiProvider as string,
      aiFeatures: {
        synthesis: settings.aiSynthesis as boolean,
        riskAnalysis: settings.aiRiskAnalysis as boolean,
        obligationExtraction: settings.aiObligationExtraction as boolean,
        semanticSearch: settings.aiSemanticSearch as boolean,
      },
      success: true,
    });
  },
};

export default function IntegrationsSettings(
  { data }: PageProps<IntegrationsData>,
) {
  const {
    user,
    emailStatus,
    smsStatus,
    whatsappStatus,
    aiProvider,
    aiFeatures,
    success,
  } = data;

  return (
    <AppLayout user={user} active="settings-integrations">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Connected Apps
                </div>
                <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight mb-3">
                  Integrations
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Providers, APIs, and AI configuration.
                </p>
              </div>
            </div>
          </header>

          {success && (
            <div class="p-4 bg-primary/10 border-2 border-primary/30 rounded-lg">
              <p class="text-primary font-bold uppercase tracking-widest text-sm">
                Integration settings saved successfully.
              </p>
            </div>
          )}

          <form method="POST" class="space-y-10">
            {/* Messaging Providers */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Messaging Providers
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Connection status for notification delivery channels.
              </p>
              <div class="grid gap-4 md:grid-cols-3">
                <ProviderCard status={emailStatus} envVar="RESEND_API_KEY" />
                <ProviderCard status={smsStatus} envVar="AT_API_KEY" />
                <ProviderCard
                  status={whatsappStatus}
                  envVar="WHATSAPP_PHONE_NUMBER_ID"
                />
              </div>
            </section>

            {/* AI Configuration */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                AI Provider
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Select which AI engine powers synthesis, risk analysis, and
                search.
              </p>
              <div class="grid gap-6 md:grid-cols-2 mb-8">
                <ProviderRadio
                  name="aiProvider"
                  value="gemini"
                  label="Gemini 1.5 Flash"
                  description="Google's fast multimodal model. Requires GEMINI_API_KEY."
                  checked={aiProvider === "gemini"}
                />
                <ProviderRadio
                  name="aiProvider"
                  value="ollama"
                  label="Ollama (Local)"
                  description="Self-hosted local model. No API key needed, runs on your server."
                  checked={aiProvider === "ollama"}
                />
              </div>

              <h3 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                AI Feature Toggles
              </h3>
              <div class="grid gap-4 md:grid-cols-2">
                <AiToggle
                  name="aiSynthesis"
                  label="Thematic Synthesis"
                  description="Cross-agreement risk and theme analysis"
                  checked={aiFeatures.synthesis}
                />
                <AiToggle
                  name="aiRiskAnalysis"
                  label="Risk Assessment"
                  description="Dispute simulation and breach scenario analysis"
                  checked={aiFeatures.riskAnalysis}
                />
                <AiToggle
                  name="aiObligationExtraction"
                  label="Obligation Extraction"
                  description="Auto-extract obligations from agreement text"
                  checked={aiFeatures.obligationExtraction}
                />
                <AiToggle
                  name="aiSemanticSearch"
                  label="Semantic Search"
                  description="Natural language search across agreements"
                  checked={aiFeatures.semanticSearch}
                />
              </div>
            </section>

            <div class="flex gap-4">
              <button
                type="submit"
                class="btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm disabled:opacity-50"
              >
                Save Integration Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}

function ProviderCard(
  { status, envVar }: { status: IntegrationStatus; envVar: string },
) {
  return (
    <div
      class={`p-6 rounded-2xl border backdrop-blur-md transition-all ${
        status.connected
          ? "border-primary/30 bg-primary/10 shadow-lg shadow-primary/10"
          : "border-border/40 bg-background/40 hover:bg-background/60"
      }`}
    >
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-bold">{status.provider}</span>
        <span
          class={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${
            status.connected
              ? "bg-primary/20 text-primary border border-primary/30"
              : "bg-muted text-muted-foreground border border-border"
          }`}
        >
          {status.connected ? "Connected" : "Not configured"}
        </span>
      </div>
      <p class="text-xs text-muted-foreground font-mono">
        {envVar}: {status.connected ? "••••••••" : "Not set"}
      </p>
    </div>
  );
}

function ProviderRadio(
  { name, value, label, description, checked }: {
    name: string;
    value: string;
    label: string;
    description: string;
    checked: boolean;
  },
) {
  return (
    <label class="flex items-start gap-4 p-5 rounded-2xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors backdrop-blur-sm">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={checked}
        class="mt-1 w-5 h-5 accent-primary shrink-0"
      />
      <div>
        <p class="font-bold text-sm text-foreground">{label}</p>
        <p class="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    </label>
  );
}

function AiToggle(
  { name, label, description, checked }: {
    name: string;
    label: string;
    description: string;
    checked: boolean;
  },
) {
  return (
    <label class="flex items-start gap-4 p-5 rounded-2xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors backdrop-blur-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked}
        class="mt-1 w-5 h-5 accent-primary shrink-0"
      />
      <div>
        <p class="font-bold text-sm text-foreground">{label}</p>
        <p class="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    </label>
  );
}
