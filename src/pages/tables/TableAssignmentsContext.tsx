import type { ReactNode } from "react";
import { useActiveWaiters } from "./useActiveWaiters";
import { useTableAssignments } from "./useTableAssignments";
import { TableAssignmentsContext } from "./useTableAssignmentsContext";

/**
 * One assignment state per page, so a table card, its detail sheet and the
 * assign dialog always agree.
 */
export function TableAssignmentsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const assignments = useTableAssignments();
  const waiters = useActiveWaiters();

  return (
    <TableAssignmentsContext.Provider value={{ ...assignments, waiters }}>
      {children}
    </TableAssignmentsContext.Provider>
  );
}
