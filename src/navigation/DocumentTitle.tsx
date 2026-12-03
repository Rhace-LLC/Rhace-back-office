import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";

/**
 * Keeps the browser tab title in sync with the current route,
 * e.g. "Orders | Rhace Backoffice".
 */

const APP_NAME = "Rhace Backoffice";

const TITLES: [pattern: string, title: string][] = [
  ["/", "Login"],
  ["/login", "Login"],
  ["/signup", "Sign Up"],
  ["/forgot-password", "Forgot Password"],
  ["/reset-password", "Reset Password"],
  ["/verify-email", "Verify Email"],
  ["/accept-invite", "Accept Invite"],
  ["/dashboard", "Dashboard"],
  ["/onboarding", "Onboarding"],
  ["/orders", "Orders"],
  ["/tables", "Tables"],
  ["/tables/waiter-assignment", "Waiter Assignment"],
  ["/reservations", "Reservations"],
  ["/inventory", "Inventory"],
  ["/category", "Categories"],
  ["/staff", "Staff"],
  ["/staff/report", "Staff Report"],
  ["/staff/shifts", "Shifts"],
  ["/myrestaurant", "My Restaurant"],
  ["/menu", "Menu"],
  ["/entertainment", "Entertainment"],
  ["/billings-and-subscriptions", "Billing & Subscription"],
  ["/wallet-and-account", "Wallet & Account"],
  ["/notifications", "Notifications"],
  ["/profile", "Profile"],
  ["/analytics", "Analytics"],
  ["/debug", "Debug"],
  ["/seeds", "Seeds"],
];

export function titleForPath(pathname: string): string {
  const hit = TITLES.find(([pattern]) =>
    matchPath({ path: pattern, end: true }, pathname)
  );
  return `${hit ? hit[1] : "Page Not Found"} | ${APP_NAME}`;
}

export function DocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);

  return null;
}

export default DocumentTitle;
