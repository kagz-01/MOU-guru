import { useState } from "preact/hooks";
import { Tenant } from "../../database/models/tenant.ts";
import {
  CredibilityEvidence,
  CredibilitySummary,
} from "../services/credibility.ts";
import { SECTORS } from "../utils/sectors.ts";
import { SUPPORTED_AUTH_LANGS } from "../utils/auth_locale.ts";

interface OrganizationManagerProps {
  tenant: Tenant;
  credibility?: CredibilitySummary;
}

export default function OrganizationManager(
  { tenant, credibility }: OrganizationManagerProps,
) {
  const [activeTab, setActiveTab] = useState("general");

  const tabs = [
    {
      id: "general",
      label: "General Info",
      icon: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    },
    {
      id: "branding",
      label: "Branding",
      icon:
        "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01",
    },
    {
      id: "legal",
      label: "Legal & Signatories",
      icon:
        "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
    },
    {
      id: "credibility",
      label: "Credibility",
      icon:
        "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z",
    },
    {
      id: "financials",
      label: "Financial Details",
      icon:
        "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    },
  ];

  return (
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Sidebar Navigation */}
      <div class="lg:col-span-3 space-y-2 sticky top-24">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            class={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-bold tracking-wide ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-background/40 text-muted-foreground hover:bg-background/80 hover:text-foreground border border-border/20"
            }`}
          >
            <svg
              class="w-5 h-5 opacity-80"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d={tab.icon}
              />
            </svg>
            {tab.label}
          </button>
        ))}

        {/* Profile Completion Widget */}
        <div class="mt-8 p-6 rounded-2xl glass-card border border-border/40 bg-background/50">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-xs font-bold uppercase tracking-widest text-foreground/80">
              Profile Setup
            </h3>
            <span class="text-primary font-bold">60%</span>
          </div>
          <div class="w-full bg-background/80 rounded-full h-2 mb-4 overflow-hidden border border-border/20">
            <div class="bg-primary h-2 rounded-full" style="width: 60%"></div>
          </div>
          <p class="text-[11px] text-muted-foreground">
            Upload your company logo to reach 70% completion.
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div class="lg:col-span-9">
        <form
          method="POST"
          class="p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 shadow-2xl relative overflow-hidden bg-background/50 backdrop-blur-xl"
        >
          {/* GENERAL INFO TAB */}
          {activeTab === "general" && (
            <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2">
              <div>
                <h2 class="text-xl font-serif font-black tracking-tight mb-2">
                  General Information
                </h2>
                <p class="text-sm text-muted-foreground mb-8">
                  Basic details about your organization.
                </p>
              </div>

              <div>
                <label
                  htmlFor="name"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Organization Name
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={tenant?.name || ""}
                  required
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="Your organization's full legal name"
                />
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="industry"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Industry/Sector
                  </label>
                  <select
                    id="industry"
                    name="industry"
                    value={tenant?.industry || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  >
                    <option value="">Select an industry</option>
                    {SECTORS.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="company_size"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Company Size
                  </label>
                  <select
                    id="company_size"
                    name="company_size"
                    value={tenant?.company_size || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  >
                    <option value="">Select company size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="201-500">201-500 employees</option>
                    <option value="501+">501+ employees</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="description"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Organization Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={tenant?.description || ""}
                  rows={4}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="Brief description of your organization and what you do"
                />
              </div>

              <div>
                <label
                  htmlFor="preferred_language"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Default Language
                </label>
                <select
                  id="preferred_language"
                  name="preferred_language"
                  value={tenant?.preferred_language || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                >
                  <option value="">Use system default (English)</option>
                  {SUPPORTED_AUTH_LANGS.map((l) => (
                    <option key={l.code} value={l.code}>{l.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* BRANDING TAB */}
          {activeTab === "branding" && (
            <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2">
              <div>
                <h2 class="text-xl font-serif font-black tracking-tight mb-2">
                  Branding & Assets
                </h2>
                <p class="text-sm text-muted-foreground mb-8">
                  Customize how your organization appears on MOUs and portals.
                </p>
              </div>

              <div class="p-8 border border-border/20 border-dashed rounded-2xl flex flex-col items-center justify-center text-center bg-background/20">
                <div class="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-4">
                  <svg
                    class="w-8 h-8"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 class="font-bold text-foreground">Upload Company Logo</h3>
                <p class="text-xs text-muted-foreground mt-1 mb-4">
                  PNG, JPG or SVG (Max 2MB)
                </p>
                <button
                  type="button"
                  class="px-4 py-2 bg-background border border-border rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-foreground/5 transition-colors"
                >
                  Choose File
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Primary Brand Color
                  </label>
                  <div class="flex items-center gap-3">
                    <input
                      type="color"
                      value="#6366f1"
                      class="w-12 h-12 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                    />
                    <input
                      type="text"
                      value="#6366f1"
                      class="flex-1 px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2">
                    Custom Subdomain
                  </label>
                  <div class="flex items-center">
                    <input
                      type="text"
                      placeholder="yourcompany"
                      class="flex-1 px-4 py-3 bg-background/40 border border-border/40 rounded-l-xl focus:outline-none focus:ring-2 focus:ring-primary/50 text-right"
                    />
                    <div class="px-4 py-3 bg-background/80 border border-l-0 border-border/40 rounded-r-xl text-muted-foreground font-mono text-sm">
                      .mouguru.com
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LEGAL TAB */}
          {activeTab === "legal" && (
            <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2">
              <div>
                <h2 class="text-xl font-serif font-black tracking-tight mb-2">
                  Legal & Signatories
                </h2>
                <p class="text-sm text-muted-foreground mb-8">
                  Official registration details and authorized signing parties.
                </p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label
                    htmlFor="registration_number"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Registration Number
                  </label>
                  <input
                    type="text"
                    id="registration_number"
                    name="registration_number"
                    value={tenant?.registration_number || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                    placeholder="e.g., 123456"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tax_id"
                    class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                  >
                    Tax ID (KRA PIN)
                  </label>
                  <input
                    type="text"
                    id="tax_id"
                    name="tax_id"
                    value={tenant?.tax_id || ""}
                    class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                    placeholder="e.g., A001234567X"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="physical_address"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Physical Address
                </label>
                <textarea
                  id="physical_address"
                  name="physical_address"
                  value={tenant?.physical_address || ""}
                  rows={3}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="Street address, city, postal code"
                />
              </div>

              <div class="pt-6 border-t border-border/20">
                <div class="flex items-center justify-between mb-6">
                  <div>
                    <h3 class="text-sm font-bold uppercase tracking-widest text-foreground">
                      Authorized Signatories
                    </h3>
                    <p class="text-xs text-muted-foreground mt-1">
                      Personnel legally authorized to sign MOUs.
                    </p>
                  </div>
                  <button
                    type="button"
                    class="px-3 py-1.5 text-xs font-bold uppercase tracking-widest bg-primary/10 text-primary rounded-lg hover:bg-primary/20"
                  >
                    Add Signatory
                  </button>
                </div>

                <div class="p-4 border border-border/30 rounded-xl bg-background/30 flex items-center gap-4">
                  <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                    JD
                  </div>
                  <div class="flex-1">
                    <p class="font-bold text-sm text-foreground">
                      {tenant?.contact_person_name || "Jane Doe"}
                    </p>
                    <p class="text-xs text-muted-foreground">
                      Chief Executive Officer
                    </p>
                  </div>
                  <div class="px-2 py-1 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20">
                    Verified
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CREDIBILITY TAB */}
          {activeTab === "credibility" && (
            <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2">
              <div class="flex items-center justify-between">
                <div>
                  <h2 class="text-xl font-serif font-black tracking-tight mb-2">
                    Credibility Engine
                  </h2>
                  <p class="text-sm text-muted-foreground">
                    Build trust by verifying your organization's credentials.
                  </p>
                </div>
                {credibility && (
                  <div class="flex flex-col items-end">
                    <span class="text-3xl font-black text-primary">
                      {credibility.score}%
                    </span>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Trust Score
                    </span>
                  </div>
                )}
              </div>

              {credibility && (
                <div class="grid gap-4 sm:grid-cols-2 mb-8">
                  {credibility.evidence.map((item: CredibilityEvidence) => (
                    <div
                      class="rounded-2xl p-5 border border-border/40 shadow-lg bg-background/60 backdrop-blur-xl"
                      key={item.title}
                    >
                      <div class="flex items-center justify-between gap-2 mb-2">
                        <p class="font-bold text-sm text-foreground">
                          {item.title}
                        </p>
                        <span
                          class={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${
                            item.status === "verified"
                              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                              : item.status === "warning"
                              ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                              : "bg-foreground/10 text-muted-foreground border border-border/40"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p class="text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              <div class="space-y-4">
                <h3 class="text-sm font-bold uppercase tracking-widest text-foreground">
                  Upload Verification Documents
                </h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div class="p-4 border border-border/30 rounded-xl bg-background/20 hover:bg-background/40 cursor-pointer transition-colors flex items-start gap-3">
                    <div class="p-2 bg-primary/10 text-primary rounded-lg mt-0.5">
                      <svg
                        class="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 class="text-sm font-bold text-foreground">
                        Certificate of Incorporation
                      </h4>
                      <p class="text-xs text-muted-foreground mt-1">
                        Upload CR12 or registration cert.
                      </p>
                    </div>
                  </div>
                  <div class="p-4 border border-border/30 rounded-xl bg-background/20 hover:bg-background/40 cursor-pointer transition-colors flex items-start gap-3">
                    <div class="p-2 bg-primary/10 text-primary rounded-lg mt-0.5">
                      <svg
                        class="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 class="text-sm font-bold text-foreground">
                        Tax Compliance (KRA)
                      </h4>
                      <p class="text-xs text-muted-foreground mt-1">
                        Upload recent TCC for verification.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FINANCIALS TAB */}
          {activeTab === "financials" && (
            <div class="space-y-10 animate-in fade-in slide-in-from-bottom-2">
              <div>
                <h2 class="text-xl font-serif font-black tracking-tight mb-2">
                  Financial Details
                </h2>
                <p class="text-sm text-muted-foreground mb-8">
                  Banking and billing information for formal agreements.
                </p>
              </div>

              <div class="p-8 border border-border/20 border-dashed rounded-2xl flex flex-col items-center justify-center text-center bg-background/20">
                <div class="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
                  <svg
                    class="w-8 h-8"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                    />
                  </svg>
                </div>
                <h3 class="font-bold text-foreground">
                  No Bank Accounts Added
                </h3>
                <p class="text-xs text-muted-foreground mt-1 mb-4">
                  Add your corporate bank details to include them in financial
                  MOUs.
                </p>
                <button
                  type="button"
                  class="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-primary/90 transition-colors"
                >
                  Add Bank Account
                </button>
              </div>

              <div>
                <label
                  htmlFor="contact_email"
                  class="block text-[11px] font-bold uppercase tracking-widest text-foreground/80 mb-2"
                >
                  Billing Contact Email
                </label>
                <input
                  type="email"
                  id="contact_email"
                  name="contact_email"
                  value={tenant?.contact_email || ""}
                  class="w-full px-4 py-3 bg-background/40 border border-border/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background/80 transition-all backdrop-blur-sm"
                  placeholder="finance@example.com"
                />
                <p class="text-xs text-muted-foreground mt-1">
                  Invoices and financial notices will be sent here.
                </p>
              </div>
            </div>
          )}

          {/* Sticky Save Button (Applies to all tabs) */}
          <div class="sticky bottom-0 z-20 -mx-6 px-6 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] mt-6 border-t border-border/20 flex gap-4 bg-background/95 backdrop-blur-xl lg:static lg:mx-0 lg:px-0 lg:py-0 lg:pb-0 lg:mt-10 lg:border-t">
            <button
              type="submit"
              class="btn w-full lg:w-auto bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/20 text-sm"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
