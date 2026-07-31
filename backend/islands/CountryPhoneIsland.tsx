import { useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";

const COUNTRIES = [
  { code: "KE", name: "Kenya", dial: "+254" },
  { code: "UG", name: "Uganda", dial: "+256" },
  { code: "TZ", name: "Tanzania", dial: "+255" },
  { code: "NG", name: "Nigeria", dial: "+234" },
  { code: "ZA", name: "South Africa", dial: "+27" },
  { code: "US", name: "United States", dial: "+1" },
  { code: "GB", name: "United Kingdom", dial: "+44" },
  // Additional commonly used African countries
  { code: "RW", name: "Rwanda", dial: "+250" },
  { code: "BI", name: "Burundi", dial: "+257" },
  { code: "ZM", name: "Zambia", dial: "+260" },
  { code: "MW", name: "Malawi", dial: "+265" },
];

export default function CountryPhoneIsland({ countryInputId = "country", phoneInputId = "phone" }: { countryInputId?: string; phoneInputId?: string }) {
  const country = useSignal<string>("");
  useEffect(() => {
    const cEl = document.getElementById(countryInputId) as HTMLInputElement | null;
    const pEl = document.getElementById(phoneInputId) as HTMLInputElement | null;

    if (!cEl || !pEl) return;

    // Initialize country select
    const wrapper = document.createElement("div");
    wrapper.className = "relative";

    const select = document.createElement("select");
    select.className = "block w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground font-bold appearance-none";
    select.id = countryInputId + "_select";

    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "Select country";
    select.appendChild(emptyOpt);

    for (const c of COUNTRIES) {
      const o = document.createElement("option");
      o.value = c.code;
      o.textContent = `${c.name} (${c.dial})`;
      select.appendChild(o);
    }

    cEl.replaceWith(select);

    select.addEventListener("change", () => {
      const selected = COUNTRIES.find((x) => x.code === select.value);
      if (selected) {
        // prefix phone if empty or doesn't start with +
        if (!pEl.value || !pEl.value.startsWith("+")) {
          pEl.value = `${selected.dial} `;
        }
      }
    });

  }, []);

  return <div />;
}
