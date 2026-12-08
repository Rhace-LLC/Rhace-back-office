import { useState } from "react";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { Check, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { cn } from "@/lib/utils";
import { useTableAssignmentsContext } from "./useTableAssignmentsContext";

interface AssignWaiterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table: { id: string; table_number: string };
}

export function AssignWaiterDialog({
  open,
  onOpenChange,
  table,
}: AssignWaiterDialogProps) {
  const { date } = useTableAssignmentsContext();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign waiter: Table {table.table_number}</DialogTitle>
          <DialogDescription>
            For today{date ? ` (${format(parseISO(date), "EEE, d MMM")})` : ""}
          </DialogDescription>
        </DialogHeader>

        {/* Unmounted on close, which resets the search box. */}
        <WaiterPicker table={table} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function WaiterPicker({
  table,
  onClose,
}: {
  table: AssignWaiterDialogProps["table"];
  onClose: () => void;
}) {
  const {
    assignments,
    tableAssignmentMap,
    pendingTableId,
    assignWaiter,
    unassignWaiter,
    waiters,
  } = useTableAssignmentsContext();

  const [search, setSearch] = useState("");
  // Which button was pressed, so only that one shows a spinner.
  const [savingId, setSavingId] = useState<string | "remove" | null>(null);

  const currentId = tableAssignmentMap[table.id]?.waiter.id;
  const saving = pendingTableId !== null;

  const tableCounts = new Map(
    assignments.map((a) => [a.waiter.id, a.table_count])
  );

  const visibleWaiters = waiters.waiters
    .filter((w) => w.full_name.toLowerCase().includes(search.toLowerCase()))
    .sort(
      (a, b) =>
        Number(b.id === currentId) - Number(a.id === currentId) ||
        a.full_name.localeCompare(b.full_name)
    );

  const handleAssign = async (waiterId: string) => {
    setSavingId(waiterId);
    if (await assignWaiter(table.id, waiterId)) onClose();
    setSavingId(null);
  };

  const handleRemove = async () => {
    setSavingId("remove");
    if (await unassignWaiter(table.id)) onClose();
    setSavingId(null);
  };

  const renderList = () => {
    if (waiters.loading) {
      return <ListSkeleton rows={3} label="Loading waiters…" />;
    }

    if (waiters.error) {
      return (
        <div className="rounded-md border border-danger-line bg-danger-soft p-4">
          <p className="text-sm text-danger">{waiters.error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={waiters.refetch}
          >
            Retry
          </Button>
        </div>
      );
    }

    if (waiters.waiters.length === 0) {
      return (
        <p className="py-6 text-center text-sm text-ink-muted">
          You have no active waiters yet.{" "}
          <Link to="/staff" className="font-medium text-brand underline">
            Add staff
          </Link>
        </p>
      );
    }

    return (
      <>
        <Input
          placeholder="Search waiter by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <ul className="max-h-72 space-y-2 overflow-y-auto">
          {visibleWaiters.length === 0 && (
            <li className="py-4 text-center text-sm text-ink-muted">
              No waiters found
            </li>
          )}

          {visibleWaiters.map((waiter) => {
            const isCurrent = waiter.id === currentId;
            const count = tableCounts.get(waiter.id) ?? 0;

            return (
              <li
                key={waiter.id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-md border border-line p-3",
                  isCurrent && "bg-inset-accent"
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {waiter.full_name}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {[waiter.email, waiter.phone].filter(Boolean).join(" · ")}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-inset px-2 py-0.5 text-xs text-ink-secondary">
                    {count} {count === 1 ? "table" : "tables"} today
                  </span>
                </div>

                {isCurrent ? (
                  <Button size="sm" variant="secondary" disabled>
                    Assigned <Check />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={() => handleAssign(waiter.id)}
                    aria-label={`Assign ${waiter.full_name}`}
                  >
                    {saving && savingId === waiter.id && (
                      <Loader2 className="animate-spin" />
                    )}
                    Assign
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </>
    );
  };

  return (
    <>
      <div className="space-y-3">{renderList()}</div>

      <DialogFooter className="gap-2">
        {currentId && (
          <Button
            variant="ghost"
            className="text-danger hover:bg-danger-soft hover:text-danger sm:mr-auto"
            disabled={saving}
            onClick={handleRemove}
          >
            {saving && savingId === "remove" && (
              <Loader2 className="animate-spin" />
            )}
            Remove assignment
          </Button>
        )}
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </DialogFooter>
    </>
  );
}
