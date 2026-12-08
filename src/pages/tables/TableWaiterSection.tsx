import { useState } from "react";
import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { AssignWaiterDialog } from "./AssignWaiterDialog";
import { useTableAssignmentsContext } from "./useTableAssignmentsContext";

interface TableWaiterSectionProps {
  table: { id: string; table_number: string };
  /** `card`: floor grid. `sheet`: table detail. `row`: assignment list. */
  variant: "card" | "sheet" | "row";
}

/** A table's waiter for today, with the assign/change control for managers. */
export function TableWaiterSection({
  table,
  variant,
}: TableWaiterSectionProps) {
  const { isOwner, isAdmin } = useAuth();
  const { tableAssignmentMap, hasLoaded, error, fetchAssignments } =
    useTableAssignmentsContext();
  const [dialogOpen, setDialogOpen] = useState(false);

  const canManage = isOwner || isAdmin;
  const assignment = tableAssignmentMap[table.id];
  // Until the first load settles, "no waiter" would be a guess.
  const initialLoading = !hasLoaded && !error;

  const renderValue = () => {
    if (error) {
      return (
        <span className="flex items-center gap-2 text-sm text-danger">
          Couldn't load waiter
          <button
            type="button"
            onClick={fetchAssignments}
            aria-label="Retry loading waiter"
            className="cursor-pointer rounded-md p-1 hover:bg-danger-soft"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
          </button>
        </span>
      );
    }

    if (initialLoading) return <Skeleton className="mt-1 h-4 w-32" />;

    return (
      <>
        <span
          className={cn(
            "block text-sm font-bold",
            variant === "card" ? "text-brand-active" : "text-ink",
            variant === "row" && !assignment && "font-medium text-ink-muted"
          )}
        >
          {assignment?.waiter.name ?? "No waiter assigned for today"}
        </span>
        {variant === "sheet" && assignment?.assignedBy && (
          <span className="block text-xs text-ink-muted">
            Assigned by {assignment.assignedBy}
          </span>
        )}
      </>
    );
  };

  return (
    <div
      className={cn(
        variant === "card" && "mt-3 rounded-md bg-inset-accent p-3",
        variant === "sheet" &&
          "mt-4 rounded-md border border-brand-accent bg-inset-accent p-4 shadow-sm",
        variant === "row" &&
          "flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      )}
    >
      <div className={cn(variant === "row" && "sm:flex sm:items-center")}>
        <span
          className={cn(
            variant === "card" &&
              "text-xs font-semibold tracking-wide text-brand-active uppercase",
            variant === "sheet" &&
              "text-xs font-medium tracking-wide text-brand uppercase",
            variant === "row" && "block text-sm font-semibold text-ink sm:w-32"
          )}
        >
          {variant === "card" && "Waiter"}
          {variant === "sheet" && "Waiter for today"}
          {variant === "row" && `Table ${table.table_number}`}
        </span>
        {renderValue()}
      </div>

      {canManage && (
        <>
          <Button
            variant="secondary"
            size={variant === "row" ? "sm" : "default"}
            className={cn(
              "cursor-pointer bg-surface text-ink-secondary hover:bg-inset",
              variant === "row"
                ? "border border-line sm:w-52"
                : "mt-2 w-full"
            )}
            disabled={initialLoading || !!error}
            onClick={() => setDialogOpen(true)}
          >
            {assignment ? "Change assigned waiter" : "Assign waiter"}
          </Button>

          <AssignWaiterDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            table={table}
          />
        </>
      )}
    </div>
  );
}
