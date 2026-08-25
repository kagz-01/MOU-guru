import { useEffect, useState } from "preact/hooks";

interface PasswordRule {
  label: string;
  test: (pw: string) => boolean;
}

const DEFAULT_RULES: PasswordRule[] = [
  { label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { label: "One uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "One lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "One number", test: (pw) => /[0-9]/.test(pw) },
  { label: "One special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

interface PasswordValidationProps {
  passwordId?: string;
  confirmPasswordId?: string;
  showConfirm?: boolean;
  rules?: PasswordRule[];
}

export default function PasswordValidation(
  {
    passwordId = "password",
    confirmPasswordId = "confirm_password",
    showConfirm = true,
    rules = DEFAULT_RULES,
  }: PasswordValidationProps,
) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    const pwInput = document.getElementById(
      passwordId,
    ) as HTMLInputElement | null;

    if (pwInput) {
      setPassword(pwInput.value);
      const onPwInput = () => setPassword(pwInput.value);
      pwInput.addEventListener("input", onPwInput);

      const form = pwInput.closest("form");
      const onsubmit = (e: Event) => {
        const pw = pwInput.value;
        const rulesPass = rules.every((r) => r.test(pw));
        if (!rulesPass) {
          e.preventDefault();
          pwInput.focus();
        }
        if (showConfirm) {
          const confirmInput = document.getElementById(
            confirmPasswordId,
          ) as HTMLInputElement | null;
          if (confirmInput && confirmInput.value !== pw) {
            e.preventDefault();
            confirmInput.focus();
          }
        }
      };
      form?.addEventListener("submit", onsubmit);

      return () => {
        pwInput.removeEventListener("input", onPwInput);
        form?.removeEventListener("submit", onsubmit);
      };
    }
  }, [passwordId, confirmPasswordId, showConfirm]);

  useEffect(() => {
    if (!showConfirm) return;
    const confirmInput = document.getElementById(
      confirmPasswordId,
    ) as HTMLInputElement | null;

    if (confirmInput) {
      setConfirmPassword(confirmInput.value);
      const onConfirmInput = () => setConfirmPassword(confirmInput.value);
      confirmInput.addEventListener("input", onConfirmInput);
      return () => confirmInput.removeEventListener("input", onConfirmInput);
    }
  }, [confirmPasswordId, showConfirm]);

  const allPassed = password.length > 0 && rules.every((r) => r.test(password));
  const confirmMatch = showConfirm && confirmPassword.length > 0 &&
    password === confirmPassword;
  const hasContent = password.length > 0;

  return (
    <div class="space-y-3">
      {/* Error when rules not met and user has typed something */}
      {hasContent && !allPassed && (
        <p class="text-[11px] text-rose-500 font-medium">
          Password does not meet requirements
        </p>
      )}
      {/* Rules checklist */}
      <div class="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {rules.map((rule) => {
          const passed = password.length > 0 && rule.test(password);
          return (
            <div key={rule.label} class="flex items-center gap-2">
              <div
                class={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  passed ? "bg-emerald-500" : "bg-border/50"
                }`}
              >
                {passed && (
                  <svg
                    class="w-2.5 h-2.5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>
              <span
                class={`text-[11px] transition-colors ${
                  passed
                    ? "text-emerald-600 font-medium"
                    : "text-muted-foreground"
                }`}
              >
                {rule.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Confirm password feedback */}
      {showConfirm && confirmPassword.length > 0 && (
        <div
          class={`flex items-center gap-2 ${
            confirmMatch ? "text-emerald-600" : "text-rose-500"
          }`}
        >
          <div
            class={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
              confirmMatch ? "bg-emerald-500" : "bg-rose-500"
            }`}
          >
            {confirmMatch
              ? (
                <svg
                  class="w-2.5 h-2.5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="3"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )
              : (
                <svg
                  class="w-2.5 h-2.5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="3"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
          </div>
          <span class="text-[11px] font-medium">
            {confirmMatch ? "Passwords match" : "Passwords do not match"}
          </span>
        </div>
      )}
    </div>
  );
}
