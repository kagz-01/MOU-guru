// islands/PasskeyManager.tsx
// Client-side passkey management for settings/dashboard
import { useState, useEffect } from "preact/hooks";

interface PasskeyInfo {
  id: string;
  device_name: string;
  created_at: string;
  last_used_at: string | null;
}

export default function PasskeyManager() {
  const [passkeys, setPasskeys] = useState<PasskeyInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPasskeys();
  }, []);

  async function loadPasskeys() {
    try {
      const res = await fetch("/api/auth/passkey/list");
      if (res.ok) {
        const data = await res.json();
        setPasskeys(data.passkeys || []);
      }
    } catch (err) {
      console.error("Failed to load passkeys:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    setRegistering(true);
    setError("");
    setSuccess("");

    try {
      // Check WebAuthn support
      if (!window.PublicKeyCredential) {
        setError("Passkeys are not supported on this device");
        setRegistering(false);
        return;
      }

      // Get registration options
      const optionsRes = await fetch("/api/auth/passkey/register/options");
      if (!optionsRes.ok) {
        const errData = await optionsRes.json();
        setError(errData.error || "Failed to get registration options");
        setRegistering(false);
        return;
      }

      const options = await optionsRes.json();

      // Convert base64url values to ArrayBuffer
      const challenge = base64UrlToBuffer(options.challenge);
      const userId = base64UrlToBuffer(options.user.id);
      const excludeCredentials = options.excludeCredentials.map(
        (cred: { id: string; type: string }) => ({
          ...cred,
          id: base64UrlToBuffer(cred.id),
        }),
      );

      // Trigger browser passkey creation
      const credential = await navigator.credentials.create({
        publicKey: {
          rp: options.rp,
          user: {
            id: userId,
            name: options.user.name,
            displayName: options.user.displayName,
          },
          challenge,
          pubKeyCredParams: options.pubKeyCredParams,
          timeout: options.timeout,
          attestation: options.attestation,
          excludeCredentials,
          authenticatorSelection: options.authenticatorSelection,
        },
      }) as PublicKeyCredential;

      if (!credential) {
        setError("Passkey creation was cancelled");
        setRegistering(false);
        return;
      }

      // Get the attestation response
      const response = credential.response as AuthenticatorAttestationResponse;

      // Format credential for server
      const credentialForServer = {
        id: credential.id,
        rawId: bufferToBase64Url(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: bufferToBase64Url(response.clientDataJSON),
          attestationObject: bufferToBase64Url(response.attestationObject),
          getTransports: () => response.getTransports(),
        },
      };

      // Verify and store with server
      const verifyRes = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credential: credentialForServer,
          challengeId: options.challenge,
          deviceName: newDeviceName || `${getDeviceType()} Passkey`,
        }),
      });

      if (!verifyRes.ok) {
        const errData = await verifyRes.json();
        setError(errData.error || "Registration failed");
        setRegistering(false);
        return;
      }

      const result = await verifyRes.json();
      setSuccess(`Passkey "${result.passkey.device_name}" registered successfully!`);
      setNewDeviceName("");
      await loadPasskeys();
    } catch (err) {
      console.error("Passkey registration error:", err);
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          setError("Passkey creation was cancelled");
        } else {
          setError("Registration failed: " + err.message);
        }
      } else {
        setError("Registration failed");
      }
    } finally {
      setRegistering(false);
    }
  }

  async function handleDelete(passkeyId: string, deviceName: string) {
    if (!confirm(`Delete passkey "${deviceName}"? You won't be able to use it to sign in.`)) {
      return;
    }

    try {
      const res = await fetch("/api/auth/passkey/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passkeyId }),
      });

      if (res.ok) {
        setSuccess(`Passkey "${deviceName}" deleted`);
        await loadPasskeys();
      } else {
        const errData = await res.json();
        setError(errData.error || "Delete failed");
      }
    } catch {
      setError("Failed to delete passkey");
    }
  }

  if (loading) {
    return (
      <div class="p-6 border border-border/50 rounded-xl">
        <div class="flex items-center gap-3 text-muted-foreground">
          <svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          Loading passkeys...
        </div>
      </div>
    );
  }

  return (
    <div class="space-y-6">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-lg font-bold text-foreground">Passkeys</h3>
          <p class="text-sm text-muted-foreground">
            Use biometrics, security keys, or device PIN to sign in
          </p>
        </div>
        <button
          onClick={handleRegister}
          disabled={registering}
          class="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {registering ? "Creating..." : "+ Add Passkey"}
        </button>
      </div>

      {error && (
        <div class="bg-rose-500/10 border border-rose-500/20 text-rose-500 px-4 py-3 rounded-xl text-sm font-bold">
          {error}
        </div>
      )}

      {success && (
        <div class="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 px-4 py-3 rounded-xl text-sm font-bold">
          {success}
        </div>
      )}

      {registering && (
        <div class="bg-primary/5 border border-primary/20 rounded-xl p-4">
          <p class="text-sm text-primary font-bold mb-2">
            Registering new passkey...
          </p>
          <input
            type="text"
            placeholder="Device name (optional)"
            value={newDeviceName}
            onChange={(e) =>
              setNewDeviceName((e.target as HTMLInputElement).value)}
            class="block w-full px-4 py-2.5 bg-background border border-border/50 rounded-lg text-foreground text-sm outline-none focus:border-primary/50 transition-all placeholder:text-muted-foreground/40"
          />
          <p class="text-xs text-muted-foreground mt-2">
            Use your fingerprint, face, or security key to complete registration
          </p>
        </div>
      )}

      {passkeys.length === 0 ? (
        <div class="p-8 border border-dashed border-border/50 rounded-xl text-center">
          <svg
            class="w-10 h-10 mx-auto text-muted-foreground/40 mb-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            stroke-width="1.5"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
            />
          </svg>
          <p class="text-sm text-muted-foreground">
            No passkeys registered yet
          </p>
          <p class="text-xs text-muted-foreground/60 mt-1">
            Add a passkey for faster, password-free sign-in
          </p>
        </div>
      ) : (
        <div class="space-y-3">
          {passkeys.map((pk) => (
            <div
              key={pk.id}
              class="flex items-center justify-between p-4 border border-border/50 rounded-xl bg-background/50"
            >
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <svg
                    class="w-5 h-5 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    stroke-width="2"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <div>
                  <p class="text-sm font-bold text-foreground">
                    {pk.device_name}
                  </p>
                  <p class="text-xs text-muted-foreground">
                    Added {formatDate(pk.created_at)}
                    {pk.last_used_at &&
                      ` · Last used ${formatDate(pk.last_used_at)}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(pk.id, pk.device_name)}
                class="text-xs text-muted-foreground hover:text-rose-500 transition-colors font-bold px-3 py-1.5 rounded-lg hover:bg-rose-500/10"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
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

function getDeviceType(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return "Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows";
  return "Device";
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
