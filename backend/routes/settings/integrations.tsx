import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import {
  getSettingsByCategory,
  upsertSettingsBulk,
} from "../../../database/models/tenant_setting.ts";

interface IntegrationsData {
  user: { name: string; role: string } | undefined;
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

    const hasOpenRouter = !!Deno.env.get("OPENROUTER_API_KEY");

    const stored = await getSettingsByCategory(user.tenant_id, "integrations");

    return ctx.render({
      user,
      aiProvider: (stored.aiProvider as string) ||
        (hasOpenRouter ? "openrouter" : "ollama"),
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
      aiProvider: form.get("aiProvider")?.toString() || "openrouter",
      aiSynthesis: form.get("aiSynthesis") === "on",
      aiRiskAnalysis: form.get("aiRiskAnalysis") === "on",
      aiObligationExtraction: form.get("aiObligationExtraction") === "on",
      aiSemanticSearch: form.get("aiSemanticSearch") === "on",
    };

    await upsertSettingsBulk(user.tenant_id, "integrations", settings);

    return ctx.render({
      user,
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
    aiProvider,
    aiFeatures,
    success,
  } = data;

  return (
    <AppLayout user={user} active="settings-integrations">
      <div class="bg-background text-foreground p-4 md:p-8 relative">
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          {success && (
            <div class="p-4 bg-primary/10 border-2 border-primary/30 rounded-lg">
              <p class="text-primary font-bold uppercase tracking-widest text-sm">
                Integration settings saved successfully.
              </p>
            </div>
          )}

          <form method="POST" class="space-y-10">
            {/* Third Party Apps */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Connected Apps
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Connect external services for notifications, data sync, and
                single sign-on.
              </p>
              <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <WorkspaceAppCard
                  name="Slack"
                  description="Receive reminder alerts directly in Slack channels."
                  icon="💬"
                  connected={false}
                />
                <WorkspaceAppCard
                  name="Salesforce"
                  description="Sync counterparty data and trigger MOU workflows."
                  icon="☁️"
                  connected={false}
                />
                <WorkspaceAppCard
                  name="Custom SMTP"
                  description="Bring your own email server for whitelabeled emails."
                  icon="📧"
                  connected={false}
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
                  value="openrouter"
                  label="OpenRouter (Free Models)"
                  description="Rotates through free AI models automatically. Requires OPENROUTER_API_KEY."
                  checked={aiProvider === "openrouter"}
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

            <div class="sticky bottom-0 z-20 -mx-4 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex gap-4 border-t border-border/20 bg-background/95 backdrop-blur-xl md:static md:mx-0 md:px-0 md:py-0 md:pb-0 md:border-0 md:bg-transparent md:backdrop-blur-none">
              <button
                type="submit"
                class="btn w-full md:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm disabled:opacity-50"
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

function WorkspaceAppCard(
  { name, description, icon, connected }: {
    name: string;
    description: string;
    icon: string;
    connected: boolean;
  },
) {
  return (
    <div
      class={`p-6 rounded-2xl border backdrop-blur-md transition-all flex flex-col justify-between h-full ${
        connected
          ? "border-primary/30 bg-primary/10 shadow-lg shadow-primary/10"
          : "border-border/40 bg-background/40"
      }`}
    >
      <div>
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-white/[0.05] border border-border/50 flex items-center justify-center text-xl">
            {icon}
          </div>
          <span class="text-sm font-bold">{name}</span>
        </div>
        <p class="text-xs text-muted-foreground leading-relaxed mb-6">
          {description}
        </p>
      </div>

      <button
        type="button"
        class={`w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${
          connected
            ? "bg-primary/20 text-primary hover:bg-primary/30"
            : "bg-white/[0.05] text-foreground hover:bg-white/[0.1] border border-border/50"
        }`}
      >
        {connected ? "Configure" : "Connect"}
      </button>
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
