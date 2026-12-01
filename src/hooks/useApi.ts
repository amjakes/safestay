import { useCallback, useEffect, useState } from "react";
import { apiError } from "../api/axios";

export function useApi<T>(load: () => Promise<T>, dependencies: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await load());
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setLoading(false);
    }
  // The caller controls refresh dependencies for endpoint parameters.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  return { data, loading, error, refresh };
}
