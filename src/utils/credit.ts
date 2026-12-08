import type { CreditBlockedReason, InstallmentStatus } from "@/types/models";

export const INSTALLMENT_STATUS_BADGE: Record<InstallmentStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  partial: "bg-blue-100 text-blue-800",
  paid: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-700",
};

/** `code` of the error when the admin has switched credit off for the module. */
export const CREDIT_NOT_AVAILABLE_CODE = "credit_not_available_for_module";

const BLOCKED_REASON_KEYS: readonly string[] = [
  "credit_account_not_found",
  "credit_account_suspended",
  "credit_overdue_installments_block_purchase",
] satisfies CreditBlockedReason[];

/** Translation key for a `purchase_blocked_reason`, or `null` when the user can buy on credit. */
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
