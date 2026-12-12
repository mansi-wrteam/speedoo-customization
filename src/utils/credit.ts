import type { CreditBlockedReason, InstallmentDueInfo, InstallmentStatus } from "@/types/models";

export const INSTALLMENT_STATUS_BADGE: Record<InstallmentStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  partial: "bg-blue-100 text-blue-800",
  paid: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-700",
};

/** Activity rows show dates as `10 Dec 2026, 03:47 PM`. */
export const formatActivityDate = (date: string | number | Date | null | undefined): string => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const day = parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const time = parsed.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${day}, ${time}`;
};

/** `code` of the error when the admin has switched credit off for the module. */
export const CREDIT_NOT_AVAILABLE_CODE = "credit_not_available_for_module";

/** `code` of the error when credit is requested for a self-pickup order. */
export const CREDIT_NOT_AVAILABLE_FOR_PICKUP_CODE = "credit_not_available_for_pickup";

/** `place_order` failures that mean the plans on screen are stale: show the message and reload them. */
export const CREDIT_PLACE_ORDER_RELOAD_CODES: readonly string[] = [
  "insufficient_credit_limit",
  "installment_plan_not_found",
  "installment_plan_not_available_for_cart",
  "credit_account_suspended",
  "credit_overdue_installments_block_purchase",
  "credit_account_not_found",
  CREDIT_NOT_AVAILABLE_CODE,
  CREDIT_NOT_AVAILABLE_FOR_PICKUP_CODE,
];

const BLOCKED_REASON_KEYS: readonly string[] = [
  "credit_account_not_found",
  "credit_account_suspended",
  "credit_overdue_installments_block_purchase",
] satisfies CreditBlockedReason[];

/** Translation key for a `purchase_blocked_reason`, or `null` when the user can buy on credit. */
/** `purchase_blocked_reason` values that show a notice on the Wallet & Credit page. */
export const SHOWN_BLOCKED_REASONS: readonly string[] = ["credit_account_suspended", "credit_overdue_installments_block_purchase"];

export const blockedReasonKey = (reason: string | null | undefined): string | null =>
  reason && BLOCKED_REASON_KEYS.includes(reason) ? reason : reason ? "credit_purchase_blocked" : null;

export const installmentRemaining = (amount: number | string, paid: number | string): number =>
  Math.max(Number(amount) - Number(paid), 0);

export const isCreditOrder = (paymentMethod: string | null | undefined): boolean =>
  paymentMethod?.toLowerCase() === "credit";

/** Credit screens show dates as `11 Jan 2027`. */
export const formatCreditDate = (date: string | number | Date | null | undefined): string => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export const isOpenInstallment = (status: string): boolean =>
  status === "pending" || status === "partial" || status === "overdue";

/** The date, or "Due on delivery" / "N months after delivery" while the order is undelivered. */
export const creditDueText = (
  item: Pick<InstallmentDueInfo, "due_date" | "due_on_delivery" | "months_after_delivery">,
  translate: (key: string) => string,
  formatDate: (date: string) => string = formatCreditDate
): string => {
  if (item.due_date) return formatDate(item.due_date);
  if (item.due_on_delivery) return translate("credit_due_on_delivery");
  const months = item.months_after_delivery ?? 0;
  if (months === 1) return translate("credit_one_month_after_delivery");
  return translate("credit_months_after_delivery").replace("{months}", String(months));
};

/** Month 2 or later of an order that is not delivered yet cannot be paid. */
export const isAwaitingDelivery = (item: Pick<InstallmentDueInfo, "due_date" | "months_after_delivery">): boolean =>
  !item.due_date && (item.months_after_delivery ?? 0) > 0;
