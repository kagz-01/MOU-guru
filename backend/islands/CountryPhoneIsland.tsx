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

export default function CountryPhoneIsland({ countryInputId = "country", phoneInputId = "phone" }: { countryInputId?: string; phoneInputId?: string }) {
  const [selected, setSelected] = useState("");

  const onChange = (e: Event) => {
    const val = (e.target as HTMLSelectElement).value;
    setSelected(val);
    const found = COUNTRIES.find((c) => c.code === val);
    if (!found) return;
    const phoneEl = document.getElementById(phoneInputId) as HTMLInputElement | null;
    if (!phoneEl) return;
    // If phone is empty or doesn't start with +, prefix the dial code
    if (!phoneEl.value || !phoneEl.value.trim().startsWith("+")) {
      phoneEl.value = `${found.dial} `;
    }
  };

  return (
    <div>
      <select
        id={countryInputId}
        name="country"
        value={selected}
        onChange={onChange}
        class="block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
      >
        <option value="">Select country</option>
        {COUNTRIES.map((c) => (
          <option value={c.code}>{c.name} ({c.dial})</option>
        ))}
      </select>
    </div>
  );
}
