import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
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
      <div class="max-w-4xl mx-auto p-6 space-y-12">
        <header class="border-b-4 border-foreground pb-8">
          <h1 class="text-6xl md:text-7xl font-serif font-black tracking-tighter uppercase leading-none">
            Integrations.
          </h1>
          <p class="text-xl md:text-2xl font-bold text-muted-foreground mt-6 uppercase tracking-widest max-w-2xl">
            Providers, APIs, and AI configuration.
          </p>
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
          <section class="border-4 border-foreground bg-background p-8 md:p-10 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <h2 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-2 pb-4 border-b-2 border-foreground">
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
          <section class="border-4 border-foreground bg-background p-8 md:p-10 shadow-[12px_12px_0px_0px_currentColor] shadow-foreground">
            <h2 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-2 pb-4 border-b-2 border-foreground">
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

            <h3 class="text-xs font-black uppercase tracking-[0.35em] text-muted-foreground mb-6 pb-4 border-b-2 border-border">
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
              class="px-8 py-3 bg-primary text-primary-foreground font-bold uppercase tracking-widest text-sm border-2 border-foreground shadow-[4px_4px_0px_0px_currentColor] shadow-foreground hover:shadow-[2px_2px_0px_0px_currentColor] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              Save Integration Settings
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

function ProviderCard(
  { status, envVar }: { status: IntegrationStatus; envVar: string },
) {
  return (
    <div
      class={`p-5 border-2 ${
        status.connected
          ? "border-primary/40 bg-primary/5"
          : "border-border bg-foreground/5"
      }`}
    >
      <div class="flex items-center justify-between mb-3">
        <span class="text-sm font-bold">{status.provider}</span>
        <span
          class={`text-[10px] font-black uppercase tracking-widest px-2 py-1 ${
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
    <label class="flex items-start gap-4 p-4 border-2 border-border hover:border-primary/40 cursor-pointer transition-colors">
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
    <label class="flex items-start gap-4 p-4 border-2 border-border hover:border-primary/40 cursor-pointer transition-colors">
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
