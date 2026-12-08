import { createContext, useContext } from "react";
import type { useActiveWaiters } from "./useActiveWaiters";
import type { useTableAssignments } from "./useTableAssignments";

export type TableAssignmentsValue = ReturnType<typeof useTableAssignments> & {
  waiters: ReturnType<typeof useActiveWaiters>;
};

export const TableAssignmentsContext =
  createContext<TableAssignmentsValue | null>(null);

export const useTableAssignmentsContext = () => {
  const value = useContext(TableAssignmentsContext);
  if (!value) {
    throw new Error(
      "useTableAssignmentsContext must be used inside TableAssignmentsProvider"
    );
  }
  return value;
};
