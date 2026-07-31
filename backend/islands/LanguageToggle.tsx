import { useEffect, useState } from "preact/hooks";
import { SUPPORTED_AUTH_LANGS } from "../utils/auth_locale.ts";

const SUPPORTED_LANGS = SUPPORTED_AUTH_LANGS;

export default function LanguageToggle() {
  const [currentLang, setCurrentLang] = useState("en");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Read current lang from cookie
    const match = document.cookie.match(/lang=([^;]+)/);
    if (match && match[1]) {
      setCurrentLang(match[1]);
    }
  }, []);

  const handleSelect = (code: string) => {
    // Try to update tenant preference via API when user is authenticated
    const cookies = document.cookie || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (token) {
      // Authenticated: prefer updating the user's personal preference first
      fetch(`/api/settings/user_language`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferred_language: code }),
      }).then((userRes) => {
        if (userRes.ok) {
          // Also update tenant default only if user is an admin (best-effort check)
          // We do a silent call to tenant API; server will authorize as needed
          fetch(`/api/settings/language`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ preferred_language: code }),
          }).catch(() => {
            // ignore
          });
          document.cookie = `lang=${code}; path=/; max-age=31536000`;
          globalThis.location.reload();
        } else {
          // fallback to tenant-only update then cookie
          fetch(`/api/settings/language`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ preferred_language: code }),
          }).finally(() => {
            document.cookie = `lang=${code}; path=/; max-age=31536000`;
            globalThis.location.reload();
          });
        }
      }).catch(() => {
        document.cookie = `lang=${code}; path=/; max-age=31536000`;
        globalThis.location.reload();
      });
    } else {
      // Not authenticated: use cookie fallback
      document.cookie = `lang=${code}; path=/; max-age=31536000`;
      globalThis.location.reload();
    }
  };

  const selected = SUPPORTED_LANGS.find((l) => l.code === currentLang) ||
    SUPPORTED_LANGS[0];

  return (
    <div class="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        class="w-10 h-10 flex items-center justify-center rounded-full border border-border/50 bg-background hover:bg-muted transition-colors shadow-sm text-xl"
        title={selected.label}
      >
        {selected.flag}
      </button>
      {isOpen && (
        <div class="absolute right-0 mt-2 w-36 bg-background border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          {SUPPORTED_LANGS.map((lang) => (
            <button
              type="button"
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              class={`w-full text-left px-4 py-2 text-sm hover:bg-primary/10 flex items-center gap-2 ${
                currentLang === lang.code
                  ? "bg-primary/5 font-bold text-primary"
                  : "text-foreground"
              }`}
            >
              <span class="text-base">{lang.flag}</span> {lang.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
