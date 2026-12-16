import { requireUser } from "../_shared/auth.ts";
import { errorMessage, handleOptions, jsonResponse } from "../_shared/http.ts";

Deno.serve(async (request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const { user, admin } = await requireUser(request);
    const { error } = await admin
      .from("sure_connections")
      .delete()
      .eq("user_id", user.id);
    if (error) throw new Error("Não foi possível remover a conexão Sure.");
    return jsonResponse({ connected: false });
  } catch (error) {
    const message = errorMessage(error);
    return jsonResponse(
      { error: message === "Unauthorized" ? "Sessão inválida." : message },
      message === "Unauthorized" ? 401 : 500,
    );
  }
});
