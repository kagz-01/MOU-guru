// islands/PasskeyLogin.tsx
// Client-side passkey authentication for the login page
import { useState } from "preact/hooks";

interface PasskeyLoginProps {
  onLoginSuccess?: (token: string) => void;
  onLoginError?: (error: string) => void;
}

export default function PasskeyLogin(
  { onLoginSuccess, onLoginError }: PasskeyLoginProps,
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePasskeyLogin() {
    setLoading(true);
    setError("");

    try {
      // Check if WebAuthn is supported
      if (
        !window.PublicKeyCredential ||
        !PublicKeyCredential.isConditionalMediationAvailable
      ) {
        setError("Passkeys are not supported on this device");
        setLoading(false);
        return;
      }

      // Check if conditional mediation is available (browser supports passkeys)
      const conditionalMediationSupported =
        await PublicKeyCredential.isConditionalMediationAvailable();

      if (!conditionalMediationSupported) {
        setError(
          "Passkeys are not available. Try using a device with biometric authentication.",
        );
        setLoading(false);
        return;
      }

      // Get email from the form if available, or prompt
      const emailInput = document.getElementById(
        "passkey-email",
      ) as HTMLInputElement | null;
      const email = emailInput?.value;

      if (!email) {
        setError("Please enter your email first, then click 'Sign in with Passkey'");
        setLoading(false);
        return;
      }

      // Get authentication options from server
      const optionsRes = await fetch("/api/auth/passkey/authenticate/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!optionsRes.ok) {
        const errData = await optionsRes.json();
        setError(errData.error || "No passkeys found for this account");
        setLoading(false);
        return;
      }

      const { options, challengeId } = await optionsRes.json();

      // Convert base64url to ArrayBuffer
      const challenge = base64UrlToBuffer(options.challenge);
      const allowCredentials = options.allowCredentials.map(
        (cred: { id: string; type: string }) => ({
          ...cred,
          id: base64UrlToBuffer(cred.id),
        }),
      );

      // Trigger browser passkey selection
      const credential = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: options.timeout,
          rpId: options.rpId,
          allowCredentials,
          userVerification: options.userVerification,
        },
      }) as PublicKeyCredential;

      if (!credential) {
        setError("Passkey authentication was cancelled");
        setLoading(false);
        return;
      }

      // Get the authenticator response
      const response = credential.response as AuthenticatorAssertionResponse;

      // Format credential for server
      const credentialForServer = {
        id: credential.id,
        rawId: bufferToBase64Url(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: bufferToBase64Url(response.clientDataJSON),
          authenticatorData: bufferToBase64Url(response.authenticatorData),
          signature: bufferToBase64Url(response.signature),
          userHandle: response.userHandle
            ? bufferToBase64Url(response.userHandle)
            : null,
        },
      };

      // Verify with server
      const verifyRes = await fetch("/api/auth/passkey/authenticate/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialForServer, challengeId }),
      });

      if (!verifyRes.ok) {
        const errData = await verifyRes.json();
        setError(errData.error || "Authentication failed");
        setLoading(false);
        return;
      }

      const result = await verifyRes.json();

      if (result.success) {
        // Set the auth token cookie and redirect
        document.cookie = `auth_token=${result.token}; path=/; max-age=86400`;
        if (onLoginSuccess) {
          onLoginSuccess(result.token);
        } else {
          window.location.href = "/dashboard";
        }
      } else {
        setError("Authentication failed");
      }
    } catch (err) {
      console.error("Passkey login error:", err);
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          setError("Passkey authentication was cancelled");
        } else if (err.name === "SecurityError") {
          setError("Security error — try refreshing the page");
        } else {
          setError("Passkey login failed. Please try again.");
        }
      } else {
        setError("Passkey login failed");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div class="space-y-2">
      <input
        type="email"
        id="passkey-email"
        placeholder="Enter your email to use passkey"
        class="block w-full px-4 py-3.5 bg-background border border-border/50 rounded-xl text-foreground text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 transition-all placeholder:text-muted-foreground/40"
      />
      <button
        type="button"
        onClick={handlePasskeyLogin}
        disabled={loading}
        class="flex items-center justify-center gap-3 w-full px-4 py-3.5 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-all duration-200 font-semibold text-sm text-primary disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg
          class="w-5 h-5 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
          />
        </svg>
        {loading ? "Authenticating..." : "Sign in with Passkey"}
      </button>
      {error && (
        <p class="text-xs text-rose-500 text-center">{error}</p>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    view[i] = binary.charCodeAt(i);
  }
  return buffer;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
