import { Tenant } from "../../database/models/tenant.ts";
import {
  OPENCORPORATES_LOOKUP_ENABLED,
  searchKenyaOpenData,
  searchOpenCorporates,
  validateAddressWithOpenStreetMap,
} from "./open_government.ts";

export type CredibilityStatus = "verified" | "warning" | "info";

export type CredibilityEvidence = {
  title: string;
  status: CredibilityStatus;
  detail: string;
  source: string;
  link?: string;
};

export type CredibilitySummary = {
  score: number;
  evidence: CredibilityEvidence[];
  sources: string[];
  last_checked: string;
  recommended_actions: string[];
};

export async function buildEntityCredibilitySummary(
  entity: {
    name?: string;
    description?: string;
    physical_address?: string | null;
    industry?: string | null;
    registration_number?: string | null;
    type?: string | null;
  },
): Promise<CredibilitySummary> {
  const evidence: CredibilityEvidence[] = [];
  const recommendedActions: string[] = [];
  const sources = new Set<string>(["Tenant Profile"]);
  let score = 0;

  if (entity.registration_number) {
    evidence.push({
      title: "Company registration provided",
      status: "info",
      detail:
        "A registration number is stored for this entity. Official registry lookup is still recommended.",
      source: "Tenant Profile",
    });
    score += 20;
  } else {
    recommendedActions.push(
      "Add the ACSK/Company registration number to improve credibility.",
    );
  }

  if (entity.description) {
    evidence.push({
      title: "Description provided",
      status: "info",
      detail: "A description is available to explain the entity's purpose.",
      source: "Tenant Profile",
    });
    score += 5;
  }

  const industryText = entity.industry || entity.type;
  if (industryText && isIndustrySupported(industryText)) {
    evidence.push({
      title: "Industry classification is aligned",
      status: "verified",
      detail:
        "The entity's sector matches common Kenyan enterprise categories.",
      source: "Tenant Profile",
    });
    score += 10;
  } else if (industryText) {
    evidence.push({
      title: "Industry classification is present",
      status: "info",
      detail: "A sector label exists but may need a more specific descriptor.",
      source: "Tenant Profile",
    });
    score += 5;
    recommendedActions.push(
      "Use a standardized sector label for better benchmarking.",
    );
  } else {
    recommendedActions.push(
      "Select an industry or sector for better credibility context.",
    );
  }

  let addressVerified = false;
  if (entity.physical_address) {
    const addressResult = await validateAddressWithOpenStreetMap(
      entity.physical_address,
    );
    sources.add("OpenStreetMap");
    if (addressResult.matched) {
      evidence.push({
        title: "Address matched in OpenStreetMap",
        status: "verified",
        detail:
          `The provided address was resolved successfully: ${addressResult.displayName}.`,
        source: "OpenStreetMap",
      });
      score += 20;
      addressVerified = true;
    } else {
      evidence.push({
        title: "Address could not be validated",
        status: "warning",
        detail:
          "OpenStreetMap did not find a strong match for the entered address.",
        source: "OpenStreetMap",
      });
      recommendedActions.push(
        "Refine the address to include city, county, and street details.",
      );
    }
  } else {
    recommendedActions.push(
      "Add a full physical address for location verification.",
    );
  }

  const openDataMatches = await searchKenyaOpenData(
    entity.name || entity.description || industryText || "",
  );
  if (openDataMatches.matched) {
    evidence.push({
      title: "Relevant Kenya Open Data records found",
      status: "verified",
      detail:
        `Found ${openDataMatches.count} matching datasets on the Kenya Open Data portal.`,
      source: "Kenya Open Data",
      link: openDataMatches.link,
    });
    score += Math.min(15, openDataMatches.count * 5);
    sources.add("Kenya Open Data");
  } else {
    recommendedActions.push(
      "Search the Kenya Open Data portal for datasets that support this organization or sector.",
    );
  }

  const corporateMatch = await searchOpenCorporates(
    entity.registration_number || entity.name,
  );
  if (corporateMatch.matched) {
    evidence.push({
      title: "OpenCorporates match found",
      status: "verified",
      detail: `A company record was found for ${
        corporateMatch.name || "this entity"
      }.`,
      source: "OpenCorporates",
      link: corporateMatch.link,
    });
    score += 15;
    sources.add("OpenCorporates");
  } else if (OPENCORPORATES_LOOKUP_ENABLED) {
    evidence.push({
      title: "OpenCorporates search attempted",
      status: "info",
      detail:
        "No matching company record was found for the provided name or registration number.",
      source: "OpenCorporates",
    });
    recommendedActions.push(
      "Review the entity name or registration number and try again.",
    );
  }

  if (entity.name) {
    evidence.push({
      title: "Legal entity name is captured",
      status: addressVerified ? "verified" : "info",
      detail: "The entity has an official name on record.",
      source: "Tenant Profile",
    });
    score += 10;
  }

  if (score === 0) {
    recommendedActions.push(
      "Start by filling in the entity's core profile details.",
    );
  }

  return {
    score: normalizeScore(score),
    evidence,
    sources: Array.from(sources),
    last_checked: new Date().toISOString(),
    recommended_actions: recommendedActions,
  };
}

function normalizeScore(score: number): number {
  if (Number.isNaN(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function isIndustrySupported(industry?: string): boolean {
  if (!industry) return false;
  const normalized = industry.trim().toLowerCase();
  const supportedIndustries = [
    "finance",
    "banking",
    "insurance",
    "telecommunications",
    "energy",
    "utilities",
    "manufacturing",
    "technology",
    "healthcare",
    "education",
    "government",
    "ngo",
    "non-profit",
  ];
  return supportedIndustries.some((entry) => normalized.includes(entry));
}

export async function buildTenantCredibilitySummary(
  tenant: Tenant,
): Promise<CredibilitySummary> {
  return await buildEntityCredibilitySummary({
    name: tenant.name,
    description: tenant.description,
    physical_address: tenant.physical_address,
    industry: tenant.industry as string | undefined,
    registration_number: tenant.registration_number,
  });
}

export async function buildPartnerCredibilitySummary(
  party: {
    name: string;
    address?: string | null;
    type?: string | null;
  },
): Promise<CredibilitySummary> {
  return await buildEntityCredibilitySummary({
    name: party.name,
    description: undefined,
    physical_address: party.address,
    industry: party.type as string | undefined,
    registration_number: undefined,
  });
}
