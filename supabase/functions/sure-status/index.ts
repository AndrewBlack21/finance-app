import { requireUser } from "../_shared/auth.ts";
import { errorMessage, handleOptions, jsonResponse } from "../_shared/http.ts";

Deno.serve(async (request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const { user, admin } = await requireUser(request);
    const { data, error } = await admin
      .from("sure_connections")
      .select("status, created_at, last_verified_at")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw new Error("Não foi possível consultar a conexão Sure.");

    return jsonResponse({
      connected: Boolean(data && data.status === "connected"),
      connectedAt: data?.created_at ?? null,
      lastVerifiedAt: data?.last_verified_at ?? null,
    });
  } catch (error) {
    const message = errorMessage(error);
    return jsonResponse(
      { error: message === "Unauthorized" ? "Sessão inválida." : message },
      message === "Unauthorized" ? 401 : 500,
    );
  }
});
