import { supabase } from "@/services/supabase/client";

export interface SureConnectionStatus {
  connected: boolean;
  connectedAt: string | null;
  lastVerifiedAt: string | null;
}

export interface SureApiResult<T> {
  data: T | null;
  error: string | null;
}

export type SureResource = "accounts" | "transactions";
export type SureTransactionMethod = "GET" | "POST" | "PATCH" | "DELETE";

async function invoke<T>(
  functionName: string,
  body: Record<string, unknown> = {},
): Promise<SureApiResult<T>> {
  const { data, error } = await supabase.functions.invoke(functionName, { body });
  if (error) return { data: null, error: error.message };
  if (data?.error) return { data: null, error: String(data.error) };
  return { data: data as T, error: null };
}

export const sureService = {
  status: () => invoke<SureConnectionStatus>("sure-status"),
  connect: (apiKey: string) =>
    invoke<{ connected: boolean }>("sure-connect", { apiKey }),
  disconnect: () => invoke<{ connected: boolean }>("sure-disconnect"),
  request: <T>(
    resource: SureResource,
    options: {
      method?: SureTransactionMethod;
      id?: string;
      query?: Record<string, string | number | boolean | undefined>;
      body?: Record<string, unknown>;
    } = {},
  ) =>
    invoke<T>("sure-api", {
      resource,
      method: options.method ?? "GET",
      ...(options.id ? { id: options.id } : {}),
      ...(options.query ? { query: options.query } : {}),
      ...(options.body ? { body: options.body } : {}),
    }),
};
