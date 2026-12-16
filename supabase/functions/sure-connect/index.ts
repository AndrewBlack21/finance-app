import { requireUser } from "../_shared/auth.ts";
import { encryptSecret } from "../_shared/crypto.ts";
import { corsHeaders, errorMessage, handleOptions, jsonResponse } from "../_shared/http.ts";

const SURE_BASE_URL = Deno.env.get("SURE_BASE_URL")?.replace(/\/$/, "");

Deno.serve(async (request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    if (!SURE_BASE_URL || !SURE_BASE_URL.startsWith("https://")) {
      throw new Error("SURE_BASE_URL must be configured as an HTTPS URL");
    }

    const { user, admin } = await requireUser(request);
    const body = await request.json();
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (apiKey.length < 20 || apiKey.length > 500) {
      return jsonResponse({ error: "Informe uma API Key válida do Sure." }, 400);
    }

    // Validate the user's own Sure key before storing it. The base URL is a
    // server-side setting, never accepted from the client (prevents SSRF).
    const validation = await fetch(
      `${SURE_BASE_URL}/api/v1/accounts?page=1&per_page=1`,
      { headers: { "X-Api-Key": apiKey, Accept: "application/json" } },
    );
    if (!validation.ok) {
      return jsonResponse({
        error: validation.status === 401 || validation.status === 403
          ? "A API Key foi recusada pelo Sure."
          : `O Sure respondeu com status ${validation.status}.`,
      }, 400);
    }

    const encrypted = await encryptSecret(apiKey);
    const { error } = await admin.from("sure_connections").upsert({
      user_id: user.id,
      sure_base_url: SURE_BASE_URL,
      credential_ciphertext: encrypted.ciphertext,
      credential_iv: encrypted.iv,
      credential_key_version: 1,
      status: "connected",
      last_verified_at: new Date().toISOString(),
    }, { onConflict: "user_id" });

    if (error) throw new Error("Não foi possível salvar a conexão Sure.");
    return jsonResponse({ connected: true });
  } catch (error) {
    const message = errorMessage(error);
    const status = message === "Unauthorized" ? 401 : 500;
    return jsonResponse({ error: status === 401 ? "Sessão inválida." : message }, status);
  }
});
