import { getConfig } from "./utils/reqConfig";
import { bookiesAxiosInstance } from "./utils/baseUrl";
import type { GetTableAssignment, Waiter } from "./menu.service";

export interface TableWaiterAssignment {
  table_id: string;
  table_number: string;
  date: string;
  waiter: Waiter;
  previous_waiter: Waiter | null;
  assignment_id: string;
  assigned_by: string;
  assigned_at: string;
}

const waiterAssignmentUrl = (restaurantId: string, tableId: string) =>
  `/menu/restaurant/${restaurantId}/tables/${tableId}/waiter-assignment/`;

/** Assignments grouped by waiter. `date` defaults to the restaurant's today. */
export const getTableAssignments = (
  token: string,
  date?: string
): Promise<GetTableAssignment> =>
  bookiesAxiosInstance(
    getConfig(
      "/menu/table-assignments/",
      "GET",
      token,
      undefined,
      date ? { date } : undefined
    )
  );

/** Assign or change a table's waiter (idempotent upsert). */
export const assignWaiterToTable = (
  token: string,
  restaurantId: string,
  tableId: string,
  body: { waiter_id: string; date?: string; notes?: string }
): Promise<TableWaiterAssignment> =>
  bookiesAxiosInstance(
    getConfig(waiterAssignmentUrl(restaurantId, tableId), "PUT", token, body)
  );

/** Remove a table's waiter (idempotent). */
export const unassignWaiterFromTable = (
  token: string,
  restaurantId: string,
  tableId: string,
  date?: string
): Promise<void> =>
  bookiesAxiosInstance(
    getConfig(
      waiterAssignmentUrl(restaurantId, tableId),
      "DELETE",
      token,
      undefined,
      date ? { date } : undefined
    )
  );
