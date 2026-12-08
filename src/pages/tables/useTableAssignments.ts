import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { Assignment, Waiter } from "@/api-services/menu.service";
import {
  assignWaiterToTable,
  getTableAssignments,
  unassignWaiterFromTable,
  type TableWaiterAssignment,
} from "@/api-services/tableAssignment.service";
import { useAuth } from "@/contexts/AuthContext";
import { parseError, parseErrorOr } from "@/api-services/utils/parseError";

export interface TableAssignmentInfo {
  waiter: Waiter;
  assignmentId: string;
  assignedBy: string;
}

/** Drops a table from whoever holds it; waiters left with no tables go too. */
const withoutTable = (list: Assignment[], tableId: string): Assignment[] =>
  list.flatMap((assignment) => {
    const tables = assignment.tables.filter((t) => t.id !== tableId);
    if (tables.length === assignment.tables.length) return [assignment];
    if (tables.length === 0) return [];
    return [{ ...assignment, tables, table_count: tables.length }];
  });

/** Mirrors a successful assignment locally, ahead of the background refetch. */
const withAssignment = (
  list: Assignment[],
  result: TableWaiterAssignment
): Assignment[] => {
  const table = list
    .flatMap((a) => a.tables)
    .find((t) => t.id === result.table_id) ?? {
    id: result.table_id,
    table_number: result.table_number,
    max_party_size: 0,
    status: "",
  };
  const next = withoutTable(list, result.table_id);
  const target = next.find((a) => a.waiter.id === result.waiter.id);

  if (!target) {
    return [
      ...next,
      {
        id: result.assignment_id,
        waiter: result.waiter,
        tables: [table],
        table_count: 1,
        notes: "",
        assigned_by: result.assigned_by,
        created_at: result.assigned_at,
      },
    ];
  }

  return next.map((a) =>
    a === target
      ? {
          ...a,
          tables: [...a.tables, table],
          table_count: a.tables.length + 1,
          assigned_by: result.assigned_by,
        }
      : a
  );
};

const mutationErrorMessage = (err: unknown, fallback: string): string => {
  // A non-JSON body (an HTML error page) is not something to show in a toast.
  if (typeof err === "string") return fallback;
  const { status, code } = (err ?? {}) as { status?: number; code?: string };
  if (status === 405 || (status === 404 && !code)) {
    return "Assigning waiters isn't available yet.";
  }
  return parseErrorOr(err, fallback);
};

/**
 * Today's waiter assignments, plus assigning and removing a table's waiter.
 * Pages under `TableAssignmentsProvider` share one instance of this.
 */
export function useTableAssignments() {
  const auth = useAuth();
  const tokenRef = useRef(auth.token);
  const restaurantIdRef = useRef(auth.restaurants[0]?.id);

  useEffect(() => {
    tokenRef.current = auth.token;
    restaurantIdRef.current = auth.restaurants[0]?.id;
  }, [auth.token, auth.restaurants]);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingTableId, setPendingTableId] = useState<string | null>(null);

  // Bumped by every read and write so a slow, older read can't undo newer state.
  const versionRef = useRef(0);

  /** `silent` resyncs without showing loading or error states. */
  const load = useCallback(async (silent: boolean): Promise<Assignment[]> => {
    const version = ++versionRef.current;
    if (!silent) {
      setLoading(true);
      setError(null);
    }

    try {
      const response = await getTableAssignments(tokenRef.current);
      if (version === versionRef.current) {
        setAssignments(response.assignments);
        setDate(response.date);
        setHasLoaded(true);
        setError(null);
      }
      return response.assignments;
    } catch (err) {
      if (!silent && version === versionRef.current) {
        setError(parseError(err) || "Unable to fetch waiters at the moment");
      }
      return [];
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchAssignments = useCallback(() => load(false), [load]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const assignWaiter = useCallback(
    async (tableId: string, waiterId: string): Promise<boolean> => {
      setPendingTableId(tableId);
      try {
        const result = await assignWaiterToTable(
          tokenRef.current,
          restaurantIdRef.current,
          tableId,
          { waiter_id: waiterId }
        );
        versionRef.current++;
        setAssignments((list) => withAssignment(list, result));
        toast.success(
          `Table ${result.table_number} assigned to ${result.waiter.name}`
        );
        load(true);
        return true;
      } catch (err) {
        toast.error(
          mutationErrorMessage(
            err,
            "Couldn't assign waiter. Please try again."
          )
        );
        return false;
      } finally {
        setPendingTableId(null);
      }
    },
    [load]
  );

  const unassignWaiter = useCallback(
    async (tableId: string): Promise<boolean> => {
      setPendingTableId(tableId);
      const tableNumber = assignments
        .flatMap((a) => a.tables)
        .find((t) => t.id === tableId)?.table_number;
      try {
        await unassignWaiterFromTable(
          tokenRef.current,
          restaurantIdRef.current,
          tableId
        );
        versionRef.current++;
        setAssignments((list) => withoutTable(list, tableId));
        toast.success(
          tableNumber
            ? `Table ${tableNumber} has no waiter now`
            : "Waiter removed"
        );
        load(true);
        return true;
      } catch (err) {
        toast.error(
          mutationErrorMessage(
            err,
            "Couldn't remove the waiter. Please try again."
          )
        );
        return false;
      } finally {
        setPendingTableId(null);
      }
    },
    [assignments, load]
  );

  const userAssignment = useMemo(
    () =>
      assignments.find((assignment) => assignment.waiter.id === auth?.user?.id),
    [assignments, auth?.user?.id]
  );

  const tableAssignmentMap = useMemo(() => {
    const map: Record<string, TableAssignmentInfo> = {};
    assignments.forEach((assignment) =>
      assignment.tables.forEach((table) => {
        map[table.id] = {
          waiter: assignment.waiter,
          assignmentId: assignment.id,
          assignedBy: assignment.assigned_by,
        };
      })
    );
    return map;
  }, [assignments]);

  return {
    assignments,
    date,
    loading,
    hasLoaded,
    error,
    pendingTableId,
    userAssignment,
    tableAssignmentMap,
    fetchAssignments,
    assignWaiter,
    unassignWaiter,
  };
}
