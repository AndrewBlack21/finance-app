import { useCallback, useEffect, useState } from "react";
import { sureService, type SureConnectionStatus } from "@/services/sure/client";
import { useAuth } from "@/hooks/useAuth";

const INITIAL_STATUS: SureConnectionStatus = {
  connected: false,
  connectedAt: null,
  lastVerifiedAt: null,
};

export function useSureConnection() {
  const { session, isHydrated } = useAuth();
  const [status, setStatus] = useState<SureConnectionStatus>(INITIAL_STATUS);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!session?.user?.id) {
      setStatus(INITIAL_STATUS);
      return { error: null as string | null };
    }

    setIsLoading(true);
    const result = await sureService.status();
    if (result.data) setStatus(result.data);
    setIsLoading(false);
    return { error: result.error };
  }, [session?.user?.id]);

  useEffect(() => {
    if (isHydrated) void refresh();
  }, [isHydrated, refresh]);

  const connect = async (apiKey: string) => {
    setIsLoading(true);
    const result = await sureService.connect(apiKey);
    if (result.data?.connected) {
      await refresh();
    } else {
      setIsLoading(false);
    }
    return { error: result.error };
  };

  const disconnect = async () => {
    setIsLoading(true);
    const result = await sureService.disconnect();
    if (!result.error) setStatus(INITIAL_STATUS);
    setIsLoading(false);
    return { error: result.error };
  };

  return { ...status, isLoading, connect, disconnect, refresh };
}
