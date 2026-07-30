import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import {
  getSettingsByCategory,
  upsertSettingsBulk,
} from "../../../database/models/tenant_setting.ts";

interface ComplianceConfig {
  kycMethods: {
    smsOtp: boolean;
    whatsappOtp: boolean;
    kraPin: boolean;
    iprs: boolean;
    maishaNamba: boolean;
    smileId: boolean;
  };
  eStampEnabled: boolean;
  eStampProvider: string;
  blockchainEnabled: boolean;
  blockchainNetwork: string;
  anchoringPolicy: string;
  defaultJurisdiction: string;
  defaultGoverningLaw: string;
  defaultConfidentiality: string;
}

interface ComplianceData {
  user: { name: string; role: string } | undefined;
  config: ComplianceConfig;
  success?: boolean;
}

const defaultConfig: ComplianceConfig = {
  kycMethods: {
    smsOtp: true,
    whatsappOtp: false,
    kraPin: true,
    iprs: false,
    maishaNamba: false,
    smileId: false,
  },
  eStampEnabled: true,
  eStampProvider: "mock",
  blockchainEnabled: true,
  blockchainNetwork: "amoy-testnet",
  anchoringPolicy: "auto",
  defaultJurisdiction: "Kenya",
  defaultGoverningLaw: "Laws of Kenya",
  defaultConfidentiality: "confidential",
};

export const handler: Handlers<ComplianceData> = {
  async GET(_req, ctx) {
    const user = ctx.state.user as {
      name: string;
      role: string;
      tenant_id: string;
    } | undefined;
    if (!user?.tenant_id) {
      return new Response("", { status: 303, headers: { Location: "/login" } });
    }

    const stored = await getSettingsByCategory(user.tenant_id, "compliance");

    const config: ComplianceConfig = {
      kycMethods: {
        smsOtp: (stored.smsOtp as boolean) ?? defaultConfig.kycMethods.smsOtp,
        whatsappOtp: (stored.whatsappOtp as boolean) ??
          defaultConfig.kycMethods.whatsappOtp,
        kraPin: (stored.kraPin as boolean) ?? defaultConfig.kycMethods.kraPin,
        iprs: (stored.iprs as boolean) ?? defaultConfig.kycMethods.iprs,
        maishaNamba: (stored.maishaNamba as boolean) ??
          defaultConfig.kycMethods.maishaNamba,
        smileId: (stored.smileId as boolean) ??
          defaultConfig.kycMethods.smileId,
      },
      eStampEnabled: (stored.eStampEnabled as boolean) ??
        defaultConfig.eStampEnabled,
      eStampProvider: (stored.eStampProvider as string) ??
        defaultConfig.eStampProvider,
      blockchainEnabled: (stored.blockchainEnabled as boolean) ??
        defaultConfig.blockchainEnabled,
      blockchainNetwork: (stored.blockchainNetwork as string) ??
        defaultConfig.blockchainNetwork,
      anchoringPolicy: (stored.anchoringPolicy as string) ??
        defaultConfig.anchoringPolicy,
      defaultJurisdiction: (stored.defaultJurisdiction as string) ??
        defaultConfig.defaultJurisdiction,
      defaultGoverningLaw: (stored.defaultGoverningLaw as string) ??
        defaultConfig.defaultGoverningLaw,
      defaultConfidentiality: (stored.defaultConfidentiality as string) ??
        defaultConfig.defaultConfidentiality,
    };

    return ctx.render({ user, config });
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
      smsOtp: form.get("smsOtp") === "on",
      whatsappOtp: form.get("whatsappOtp") === "on",
      kraPin: form.get("kraPin") === "on",
      iprs: form.get("iprs") === "on",
      maishaNamba: form.get("maishaNamba") === "on",
      smileId: form.get("smileId") === "on",
      eStampEnabled: form.get("eStampEnabled") === "on",
      eStampProvider: form.get("eStampProvider")?.toString() || "mock",
      blockchainEnabled: form.get("blockchainEnabled") === "on",
      blockchainNetwork: form.get("blockchainNetwork")?.toString() ||
        "amoy-testnet",
      anchoringPolicy: form.get("anchoringPolicy")?.toString() || "auto",
      defaultJurisdiction: form.get("defaultJurisdiction")?.toString() ||
        "Kenya",
      defaultGoverningLaw: form.get("defaultGoverningLaw")?.toString() ||
        "Laws of Kenya",
      defaultConfidentiality: form.get("defaultConfidentiality")?.toString() ||
        "confidential",
    };

    await upsertSettingsBulk(user.tenant_id, "compliance", settings);

    const config: ComplianceConfig = {
      kycMethods: {
        smsOtp: settings.smsOtp as boolean,
        whatsappOtp: settings.whatsappOtp as boolean,
        kraPin: settings.kraPin as boolean,
        iprs: settings.iprs as boolean,
        maishaNamba: settings.maishaNamba as boolean,
        smileId: settings.smileId as boolean,
      },
      eStampEnabled: settings.eStampEnabled as boolean,
      eStampProvider: settings.eStampProvider as string,
      blockchainEnabled: settings.blockchainEnabled as boolean,
      blockchainNetwork: settings.blockchainNetwork as string,
      anchoringPolicy: settings.anchoringPolicy as string,
      defaultJurisdiction: settings.defaultJurisdiction as string,
      defaultGoverningLaw: settings.defaultGoverningLaw as string,
      defaultConfidentiality: settings.defaultConfidentiality as string,
    };

    return ctx.render({ user, config, success: true });
  },
};

export default function ComplianceSettings(
  { data }: PageProps<ComplianceData>,
) {
  const { user, config, success } = data;

  return (
    <AppLayout user={user} active="settings-compliance">
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8 relative">
        <div class="fixed top-0 right-1/3 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[130px] pointer-events-none" />
        <div class="fixed bottom-0 left-1/4 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[110px] pointer-events-none" />
        <div class="relative z-10 max-w-6xl mx-auto space-y-10 pb-20">
          <header class="animate-fade-in">
            <div class="relative overflow-hidden p-8 md:p-12 rounded-[2.5rem] bg-background/40 backdrop-blur-2xl border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
              <div class="relative z-10">
                <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest mb-4">
                  Legal & Security
                </div>
                <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight mb-3">
                  Compliance
                </h1>
                <p class="text-muted-foreground text-base max-w-2xl leading-relaxed">
                  Verification, anchoring, and legal defaults.
                </p>
              </div>
            </div>
          </header>

          {success && (
            <div class="p-4 bg-primary/10 border-2 border-primary/30 rounded-lg">
              <p class="text-primary font-bold uppercase tracking-widest text-sm">
                Compliance settings saved successfully.
              </p>
            </div>
          )}

          <form method="POST" class="space-y-10">
            {/* Identity Verification */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Identity Verification (KYC)
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Select which verification methods are required when parties sign
                agreements.
              </p>
              <div class="grid gap-4 md:grid-cols-2">
                <KycToggle
                  name="smsOtp"
                  label="SMS OTP"
                  description="One-time code via SMS"
                  checked={config.kycMethods.smsOtp}
                />
                <KycToggle
                  name="whatsappOtp"
                  label="WhatsApp OTP"
                  description="One-time code via WhatsApp"
                  checked={config.kycMethods.whatsappOtp}
                />
                <KycToggle
                  name="kraPin"
                  label="KRA PIN"
                  description="Kenya Revenue Authority PIN"
                  checked={config.kycMethods.kraPin}
                />
                <KycToggle
                  name="iprs"
                  label="IPRS"
                  description="Integrated Population Registration System (National ID)"
                  checked={config.kycMethods.iprs}
                />
                <KycToggle
                  name="maishaNamba"
                  label="Maisha Namba"
                  description="Kenya digital identity number"
                  checked={config.kycMethods.maishaNamba}
                />
                <KycToggle
                  name="smileId"
                  label="Smile ID"
                  description="Biometric document + selfie verification"
                  checked={config.kycMethods.smileId}
                />
              </div>
            </section>

            {/* E-Stamp */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                E-Stamp & Stamp Duty
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Configure KRA stamp duty calculation and e-stamp registration.
              </p>
              <div class="space-y-6">
                <label class="flex items-center gap-4 p-5 rounded-2xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors backdrop-blur-sm">
                  <input
                    type="checkbox"
                    name="eStampEnabled"
                    defaultChecked={config.eStampEnabled}
                    class="w-5 h-5 accent-primary"
                  />
                  <div>
                    <p class="font-bold text-sm">Enable E-Stamp Requirement</p>
                    <p class="text-xs text-muted-foreground">
                      Require e-stamp registration before finalization
                    </p>
                  </div>
                </label>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Stamp Provider
                  </label>
                  <select
                    name="eStampProvider"
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  >
                    <option
                      value="mock"
                      selected={config.eStampProvider === "mock"}
                    >
                      Mock (Development)
                    </option>
                    <option
                      value="kra"
                      selected={config.eStampProvider === "kra"}
                    >
                      KRA Live
                    </option>
                  </select>
                </div>
              </div>
            </section>

            {/* Blockchain Anchoring */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Blockchain Anchoring
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Configure Polygon blockchain anchoring for finalized agreements.
              </p>
              <div class="space-y-6">
                <label class="flex items-center gap-4 p-5 rounded-2xl border border-border/40 bg-background/40 hover:bg-background/60 hover:border-primary/40 cursor-pointer transition-colors backdrop-blur-sm">
                  <input
                    type="checkbox"
                    name="blockchainEnabled"
                    defaultChecked={config.blockchainEnabled}
                    class="w-5 h-5 accent-primary"
                  />
                  <div>
                    <p class="font-bold text-sm">Enable Blockchain Anchoring</p>
                    <p class="text-xs text-muted-foreground">
                      Anchor finalized agreement hashes to Polygon
                    </p>
                  </div>
                </label>
                <div class="grid gap-6 md:grid-cols-2">
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                      Network
                    </label>
                    <select
                      name="blockchainNetwork"
                      class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                    >
                      <option
                        value="amoy-testnet"
                        selected={config.blockchainNetwork === "amoy-testnet"}
                      >
                        Polygon Amoy Testnet
                      </option>
                      <option
                        value="mainnet"
                        selected={config.blockchainNetwork === "mainnet"}
                      >
                        Polygon Mainnet
                      </option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                      Anchoring Policy
                    </label>
                    <select
                      name="anchoringPolicy"
                      class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                    >
                      <option
                        value="auto"
                        selected={config.anchoringPolicy === "auto"}
                      >
                        Automatic on finalization
                      </option>
                      <option
                        value="manual"
                        selected={config.anchoringPolicy === "manual"}
                      >
                        Manual trigger only
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* Legal Defaults */}
            <section class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl">
              <h2 class="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground pb-4 border-b border-border/20 mb-6">
                Legal Defaults
              </h2>
              <p class="text-sm text-muted-foreground mb-8">
                Default values pre-filled when creating new agreements.
              </p>
              <div class="grid gap-6 md:grid-cols-3">
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Default Jurisdiction
                  </label>
                  <select
                    name="defaultJurisdiction"
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  >
                    <option
                      value="Kenya"
                      selected={config.defaultJurisdiction === "Kenya"}
                    >
                      Kenya
                    </option>
                    <option
                      value="Uganda"
                      selected={config.defaultJurisdiction === "Uganda"}
                    >
                      Uganda
                    </option>
                    <option
                      value="Tanzania"
                      selected={config.defaultJurisdiction === "Tanzania"}
                    >
                      Tanzania
                    </option>
                    <option
                      value="Rwanda"
                      selected={config.defaultJurisdiction === "Rwanda"}
                    >
                      Rwanda
                    </option>
                    <option
                      value="EAC"
                      selected={config.defaultJurisdiction === "EAC"}
                    >
                      East African Community
                    </option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Governing Law
                  </label>
                  <input
                    type="text"
                    name="defaultGoverningLaw"
                    defaultValue={config.defaultGoverningLaw}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Confidentiality Level
                  </label>
                  <select
                    name="defaultConfidentiality"
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm text-sm appearance-none"
                  >
                    <option
                      value="public"
                      selected={config.defaultConfidentiality === "public"}
                    >
                      Public
                    </option>
                    <option
                      value="internal"
                      selected={config.defaultConfidentiality === "internal"}
                    >
                      Internal
                    </option>
                    <option
                      value="confidential"
                      selected={config.defaultConfidentiality ===
                        "confidential"}
                    >
                      Confidential
                    </option>
                    <option
                      value="secret"
                      selected={config.defaultConfidentiality === "secret"}
                    >
                      Secret
                    </option>
                  </select>
                </div>
              </div>
            </section>

            <div class="flex gap-4">
              <button
                type="submit"
                class="btn bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm disabled:opacity-50"
              >
                Save Compliance Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}

function KycToggle(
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
