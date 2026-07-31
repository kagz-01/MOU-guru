import { useState } from "preact/hooks";

const COUNTRIES = [
  { code: "KE", name: "Kenya", dial: "+254" },
  { code: "UG", name: "Uganda", dial: "+256" },
  { code: "TZ", name: "Tanzania", dial: "+255" },
  { code: "NG", name: "Nigeria", dial: "+234" },
  { code: "ZA", name: "South Africa", dial: "+27" },
  { code: "US", name: "United States", dial: "+1" },
  { code: "GB", name: "United Kingdom", dial: "+44" },
  { code: "RW", name: "Rwanda", dial: "+250" },
  { code: "BI", name: "Burundi", dial: "+257" },
  { code: "ZM", name: "Zambia", dial: "+260" },
  { code: "MW", name: "Malawi", dial: "+265" },
];

export default function CountryPhoneIsland(
  { countryInputId = "country", phoneInputId = "phone" }: {
    countryInputId?: string;
    phoneInputId?: string;
  },
) {
  const [selected, setSelected] = useState("");

  // Remove any existing non-select input with the same id to avoid overlap
  // (runs only on client)
  if (typeof window !== "undefined") {
    const existing = document.getElementById(countryInputId);
    if (existing && existing.tagName !== "SELECT") {
      existing.remove();
    }
  }

  const onChange = (e: Event) => {
    const val = (e.target as HTMLSelectElement).value;
    setSelected(val);
    const found = COUNTRIES.find((c) => c.code === val);
    if (!found) return;
    const phoneEl = document.getElementById(phoneInputId) as
      | HTMLInputElement
      | null;
    if (!phoneEl) return;
    // Force prefix the dial code and preserve rest of number if present
    const existing = phoneEl.value || "";
    // Remove any leading +digits and spaces
    const stripped = existing.replace(/^\+?[0-9\s-]+/, "").trim();
    phoneEl.value = stripped ? `${found.dial} ${stripped}` : `${found.dial} `;
  };

  // Use a distinct select id to avoid clashing with server-rendered inputs
  const selectId = `${countryInputId}_select`;

  return (
    <div>
      <select
        id={selectId}
        name="country"
        value={selected}
        onChange={onChange}
        class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-auto focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
      >
        <option value="">Select country</option>
        {COUNTRIES.map((c) => (
          <option value={c.code}>{c.name} ({c.dial})</option>
        ))}
      </select>
    </div>
  );
}
