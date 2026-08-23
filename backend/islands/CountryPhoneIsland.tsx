import { useRef } from "preact/hooks";

const COUNTRIES = [
  { code: "KE", name: "Kenya", dial: "+254", digits: 9 },
  { code: "UG", name: "Uganda", dial: "+256", digits: 9 },
  { code: "TZ", name: "Tanzania", dial: "+255", digits: 9 },
  { code: "NG", name: "Nigeria", dial: "+234", digits: 10 },
  { code: "ZA", name: "South Africa", dial: "+27", digits: 9 },
  { code: "US", name: "United States", dial: "+1", digits: 10 },
  { code: "GB", name: "United Kingdom", dial: "+44", digits: 10 },
  { code: "RW", name: "Rwanda", dial: "+250", digits: 9 },
  { code: "BI", name: "Burundi", dial: "+257", digits: 8 },
  { code: "ZM", name: "Zambia", dial: "+260", digits: 9 },
  { code: "MW", name: "Malawi", dial: "+265", digits: 9 },
];

export default function CountryPhoneIsland(
  { countryInputId = "country", phoneInputId = "phone" }: {
    countryInputId?: string;
    phoneInputId?: string;
  },
) {
  const phoneRef = useRef<HTMLInputElement>(null);
  const hiddenRef = useRef<HTMLInputElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);

  const selectId = `${countryInputId}_select`;

  const onSelectChange = (e: Event) => {
    const val = (e.target as HTMLSelectElement).value;
    const found = COUNTRIES.find((c) => c.code === val);

    // Update country hidden input
    const countryHidden = document.getElementById(countryInputId) as
      | HTMLInputElement
      | null;
    if (countryHidden) countryHidden.value = found ? found.name : "";

    // Update dial code badge
    if (badgeRef.current) {
      badgeRef.current.textContent = found ? found.dial : "";
    }

    // Reset local number
    if (phoneRef.current) {
      phoneRef.current.value = "";
      phoneRef.current.placeholder = found
        ? "0".repeat(found.digits)
        : "Phone number";
      phoneRef.current.maxLength = found?.digits || 10;
    }

    syncHidden(found?.dial || "", "");
  };

  const onPhoneInput = (e: Event) => {
    const input = e.target as HTMLInputElement;
    // Strip anything that isn't a digit
    const digits = input.value.replace(/\D/g, "").slice(
      0,
      COUNTRIES.find((c) => badgeRef.current?.textContent === c.dial)?.digits ||
        10,
    );
    input.value = digits;

    const dial = badgeRef.current?.textContent || "";
    syncHidden(dial, digits);
  };

  const syncHidden = (dial: string, local: string) => {
    if (hiddenRef.current) {
      hiddenRef.current.value = dial && local ? `${dial}${local}` : "";
    }
  };

  return (
    <div class="space-y-2">
      {/* Hidden inputs for form submission */}
      <input
        type="hidden"
        name="phone"
        id={phoneInputId}
        ref={hiddenRef}
        value=""
      />
      <input type="hidden" name={countryInputId} id={countryInputId} value="" />

      <select
        id={selectId}
        name={countryInputId}
        onChange={onSelectChange}
        class="block w-full px-4 py-3 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all appearance-none"
      >
        <option value="" disabled selected>Select country</option>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>{c.name} ({c.dial})</option>
        ))}
      </select>

      <div class="flex items-center" id={`${phoneInputId}_wrapper`}>
        {/* Locked dial code badge */}
        <span
          ref={badgeRef}
          class="shrink-0 px-3 py-3 bg-primary/10 border border-primary/30 border-r-0 rounded-l-xl text-sm font-bold text-primary select-none min-w-[4rem] text-center"
        >
        </span>
        {/* Editable local number */}
        <input
          type="tel"
          ref={phoneRef}
          inputmode="numeric"
          onInput={onPhoneInput}
          placeholder="Phone number"
          class="block flex-1 px-4 py-3 bg-background border border-border/50 rounded-r-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40 tabular-nums"
        />
      </div>
    </div>
  );
}
