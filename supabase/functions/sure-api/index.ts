import { requireUser } from "../_shared/auth.ts";
import { decryptSecret } from "../_shared/crypto.ts";
import { errorMessage, handleOptions, jsonResponse } from "../_shared/http.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TRANSACTION_QUERY_KEYS = new Set([
  "page", "per_page", "account_id", "category_id", "merchant_id",
  "start_date", "end_date", "min_amount", "max_amount", "type", "search",
]);

Deno.serve(async (request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const { user, admin } = await requireUser(request);
    const { data: connection, error } = await admin
      .from("sure_connections")
      .select("sure_base_url, credential_ciphertext, credential_iv, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !connection || connection.status !== "connected") {
      return jsonResponse({ error: "Conecte sua conta Sure antes de continuar." }, 409);
    }

    const payload = await request.json();
    const resource = payload.resource;
    const method = payload.method ?? "GET";
    const id = payload.id;

    if (resource !== "accounts" && resource !== "transactions") {
      return jsonResponse({ error: "Recurso não permitido." }, 400);
    }
    if (resource === "accounts" && method !== "GET") {
      return jsonResponse({ error: "Contas estão disponíveis somente para consulta nesta versão." }, 405);
    }
    if (resource === "transactions" && !["GET", "POST", "PATCH", "DELETE"].includes(method)) {
      return jsonResponse({ error: "Método não permitido." }, 405);
    }
    if (id !== undefined && (resource !== "transactions" || typeof id !== "string" || !UUID.test(id))) {
      return jsonResponse({ error: "Identificador inválido." }, 400);
    }
    if (resource === "transactions" && method === "POST" && id !== undefined) {
      return jsonResponse({ error: "POST deve ser enviado para a coleção de transações." }, 400);
    }
    if (resource === "transactions" && ["PATCH", "DELETE"].includes(method) && !id) {
      return jsonResponse({ error: "Informe o ID da transação." }, 400);
    }

    const url = new URL(`${connection.sure_base_url}/api/v1/${resource}${id ? `/${id}` : ""}`);
    if (method === "GET" && resource === "transactions") {
      const query = payload.query && typeof payload.query === "object" ? payload.query : {};
      for (const [key, value] of Object.entries(query)) {
        if (!TRANSACTION_QUERY_KEYS.has(key) || value === undefined || value === null) continue;
        if (key === "per_page" && (Number(value) < 1 || Number(value) > 100)) {
          return jsonResponse({ error: "per_page deve estar entre 1 e 100." }, 400);
        }
        url.searchParams.set(key, String(value));
      }
    }
    if (method === "GET" && resource === "accounts") {
      url.searchParams.set("page", "1");
      url.searchParams.set("per_page", "100");
    }

    let body: string | undefined;
    if (method === "POST" || method === "PATCH") {
      if (!payload.body || typeof payload.body !== "object" || !payload.body.transaction) {
        return jsonResponse({ error: "O corpo deve conter o objeto transaction do Sure." }, 400);
      }
      body = JSON.stringify(payload.body);
    }

    const apiKey = await decryptSecret(
      connection.credential_ciphertext,
      connection.credential_iv,
    );
    const upstream = await fetch(url, {
      method,
      headers: {
        "X-Api-Key": apiKey,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
    });

    const responseBody = await upstream.text();
    return new Response([204, 205, 304].includes(upstream.status) ? null : responseBody, {
      status: upstream.status,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = errorMessage(error);
    return jsonResponse(
      { error: message === "Unauthorized" ? "Sessão inválida." : "Falha ao comunicar com o Sure." },
      message === "Unauthorized" ? 401 : 502,
    );
  }
});
