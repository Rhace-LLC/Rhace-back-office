import { useCallback, useEffect, useState } from "react";
import { getActiveWaiters, type Staff } from "@/api-services/staffService";
import { parseErrorOr } from "@/api-services/utils/parseError";
import { useAuth } from "@/contexts/AuthContext";

/** Waiters a table can be given to. Only owners and admins fetch the list. */
export function useActiveWaiters() {
  const { token, isOwner, isAdmin } = useAuth();
  const canManage = isOwner || isAdmin;

  const [waiters, setWaiters] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(canManage);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!canManage) return;
    setLoading(true);
    setError(null);

    try {
      setWaiters(await getActiveWaiters(token));
    } catch (err) {
      setError(parseErrorOr(err, "Unable to fetch waiters at the moment"));
    } finally {
      setLoading(false);
    }
  }, [canManage, token]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { waiters, loading, error, refetch };
}
