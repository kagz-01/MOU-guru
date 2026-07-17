const USER_AGENT = "MOU-Guru/1.0 (+https://mou-guru.co.ke)";
const OPENDATA_API_BASE = Deno.env.get("OPENDATA_API_BASE") ||
  "https://opendata.go.ke/api/3/action";
const OPENCORPORATES_API_KEY = Deno.env.get("OPENCORPORATES_API_KEY") || "";
const OPENCORPORATES_BASE = "https://api.opencorporates.com/v0.4";
const API_TIMEOUT_MS = Number(
  Deno.env.get("OPEN_GOVERNMENT_TIMEOUT_MS") || "4500",
);

async function fetchJson<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    return await response.json() as T;
  } catch (_error) {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const OPENCORPORATES_LOOKUP_ENABLED = Boolean(OPENCORPORATES_API_KEY);

export async function validateAddressWithOpenStreetMap(
  address: string,
): Promise<{ matched: boolean; displayName?: string }> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ke&q=${
      encodeURIComponent(address)
    }`;
  const records = await fetchJson<Array<{ display_name?: string }>>(url);

  if (!records || records.length === 0) {
    return { matched: false };
  }

  return {
    matched: true,
    displayName: records[0].display_name,
  };
}

export async function searchKenyaOpenData(query: string): Promise<{
  matched: boolean;
  count: number;
  link?: string;
}> {
  if (!query.trim()) {
    return { matched: false, count: 0 };
  }

  const url = `${OPENDATA_API_BASE}/package_search?q=${
    encodeURIComponent(query)
  }&rows=3`;
  const response = await fetchJson<
    {
      result?: {
        count: number;
        results: Array<{ name: string; title?: string }>;
      };
    }
  >(url);

  if (!response?.result || response.result.count === 0) {
    return { matched: false, count: 0 };
  }

  return {
    matched: true,
    count: response.result.count,
    link: response.result.results[0]?.name
      ? `https://opendata.go.ke/dataset/${response.result.results[0].name}`
      : undefined,
  };
}

export async function searchOpenCorporates(
  query?: string,
): Promise<{ matched: boolean; name?: string; link?: string }> {
  if (!query || !query.trim() || !OPENCORPORATES_LOOKUP_ENABLED) {
    return { matched: false };
  }

  const url = new URL(`${OPENCORPORATES_BASE}/companies/search`);
  url.searchParams.set("q", query);
  url.searchParams.set("jurisdiction_code", "ke");
  url.searchParams.set("per_page", "3");

  const response = await fetchJson<{
    results?: {
      companies: Array<{
        company: {
          name: string;
          open_corporates_url?: string;
        };
      }>;
    };
  }>(url.toString());

  const companies = response?.results?.companies;
  if (!companies || companies.length === 0) {
    return { matched: false };
  }

  const company = companies[0].company;
  return {
    matched: true,
    name: company.name,
    link: company.open_corporates_url,
  };
}
