import { useEffect } from "react";
import { useSelector } from "react-redux";
import { ContentHOC } from "@/components/nocontent";
import type { RootState } from "@/store/store";
import { TableWaiterSection } from "../TableWaiterSection";
import { useTableAssignmentsContext } from "../useTableAssignmentsContext";
import { TABLE_LIST_KEY, useTableData } from "../useTableData";

/** Every table with its waiter for today, assignable in place. */
export function TableAssignmentList() {
  const allTables = useSelector(
    (state: RootState) => state.table.data[TABLE_LIST_KEY]
  );
  const { fetchLoading, fetchError, fetchAllData } = useTableData({});
  const { tableAssignmentMap, hasLoaded, error } = useTableAssignmentsContext();

  // Fetch once; the list is kept in the store afterwards.
  useEffect(() => {
    if (!allTables) fetchAllData();
  }, [allTables, fetchAllData]);

  const tables = allTables ?? [];
  const assignedCount = tables.filter((t) => tableAssignmentMap[t.id]).length;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-ink">Tables</h2>
        {hasLoaded && !error && tables.length > 0 && (
          <span className="rounded-full bg-inset-accent px-3 py-1 text-xs font-medium text-brand-active">
            {assignedCount} of {tables.length} tables have a waiter today
          </span>
        )}
      </div>

      <ContentHOC
        skeleton="list"
        loading={fetchLoading}
        error={!!fetchError}
        noContent={tables.length === 0}
        loadingText="Fetching Tables. Please Wait."
        noContentMessage="No tables yet"
        noContentBtnText="Reload Tables"
        noContentAction={fetchAllData}
        errMessage={fetchError || "Failed to load tables."}
        actionFn={fetchAllData}
      >
        <div className="divide-y divide-line rounded-md border border-line bg-surface">
          {tables.map((table) => (
            <TableWaiterSection key={table.id} table={table} variant="row" />
          ))}
        </div>
      </ContentHOC>
    </section>
  );
}
