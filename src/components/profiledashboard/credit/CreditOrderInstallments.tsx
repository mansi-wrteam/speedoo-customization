import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useSelector } from "react-redux";
import { CiWallet } from "react-icons/ci";
import { MdInfoOutline, MdLocalShipping } from "react-icons/md";
import { MdCalendarMonth, MdCheck, MdCheckCircle, MdKeyboardArrowDown } from "react-icons/md";
import { t } from "@/utils/translation";
import * as api from "@/api/apiRoutes";
import { creditDueText, installmentRemaining, isAwaitingDelivery, isOpenInstallment } from "@/utils/credit";
import CardSkeleton from "@/components/skeleton/CardSkeleton";
import WalletBalanceModal from "@/components/profiledashboard/wallet/WalletBalanceModal";
import RedeemCouponModal from "@/components/profiledashboard/coupon/RedeemCouponModal";
import type { Id } from "@/types/common";
import type { RootState } from "@/types/state";
import type { CreditOrderDetailData, MonthlyInstallment } from "@/types/models";
import CreditPayModal from "./CreditPayModal";
import { useInstallmentPay } from "./useInstallmentPay";
import { useMoney } from "./useMoney";

const remainingOf = (item: MonthlyInstallment) =>
  Number(item.remaining ?? installmentRemaining(item.amount, item.paid_amount));

type DotKind = "paid" | "next" | "overdue" | "overdue-ring" | "idle";

const isLocked = (item: MonthlyInstallment) => item.status !== "paid" && isAwaitingDelivery(item);

const Dot = ({ kind }: { kind: DotKind }) => {
  if (kind === "paid") {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-white">
        <MdCheck size={14} />
      </span>
    );
  }
  const ring =
    kind === "next"
      ? "border-[var(--brand-foreground-default)]"
      : kind === "overdue" || kind === "overdue-ring"
        ? "border-red-600"
        : "border-[var(--border-default)]";
  const fill = kind === "next" || kind === "overdue" ? "bg-[var(--brand-foreground-default)]" : "";
  return (
    <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white ${ring}`}>
      {fill && <span className={`h-2 w-2 rounded-full ${fill}`} />}
    </span>
  );
};

export interface CreditOrderInstallmentsProps {
  orderId: Id;
}

const CreditOrderInstallments = ({ orderId }: CreditOrderInstallmentsProps) => {
  const money = useMoney();
  const balance = Number(useSelector((state: RootState) => state.User.user?.balance) ?? 0);
  const [detail, setDetail] = useState<CreditOrderDetailData | null>(null);
  const [months, setMonths] = useState<MonthlyInstallment[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [folded, setFolded] = useState(false);
  const [otherAmountOpen, setOtherAmountOpen] = useState(false);
  const [recharge, setRecharge] = useState(false);
  const [redeem, setRedeem] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(null);
    try {
      const [order, monthly] = await Promise.all([
        api.getCreditOrder({ orderId }),
        api.getCreditInstallments({ orderId, limit: 100 }),
      ]);
      if (order.status == 1 && monthly.status == 1) {
        setDetail(order.data);
        setMonths([...monthly.data].sort((a, b) => a.installment_no - b.installment_no));
      } else {
        setFailed((order.status != 1 ? order.message : monthly.message) || t("credit_load_failed"));
      }
    } catch (error) {
      console.log("Error", error);
      setFailed(t("credit_load_failed"));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  const { pay, paying } = useInstallmentPay({ onReload: load });

  if (loading && !detail) return <CardSkeleton height={360} />;

  if (failed || !detail) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-[var(--foreground-secondary)]">{failed || t("credit_load_failed")}</p>
        <button type="button" onClick={load} className="text-sm text-[var(--brand-foreground-default)] underline">
          {t("credit_try_again")}
        </button>
      </div>
    );
  }

  const first = months[0];
  const next = months.find((item) => isOpenInstallment(item.status));
  const amountDue = next ? remainingOf(next) : 0;
  const awaitingDelivery = !!next && isAwaitingDelivery(next);
  const wasCancelled = !next && months.some((item) => item.status === "cancelled");
  const lowWallet = !!next && balance < amountDue;
  const extra = (first?.items_count ?? 0) > 1 ? ` + ${(first?.items_count ?? 1) - 1} ${t("credit_more_items")}` : "";
  const title = first?.product_name ? `${first.product_name}${extra}` : `${t("order")} #${orderId}`;
  const fee = Number(detail.fee ?? 0);

  const dotKind = (item: MonthlyInstallment): DotKind => {
    if (item.status === "paid") return "paid";
    if (item === next) return isLocked(item) ? "idle" : item.status === "overdue" ? "overdue" : "next";
    return item.status === "overdue" ? "overdue-ring" : "idle";
  };

  const statusText = (item: MonthlyInstallment) => {
    if (item.status === "paid") return { text: t("credit_paid"), className: "text-green-600" };
    if (item.status === "overdue") return { text: t("credit_overdue"), className: "text-red-600" };
    if (item === next && isLocked(item)) return { text: t("credit_after_delivery"), className: "text-[var(--foreground-tertiary)]" };
    if (item === next) return { text: t("credit_next_payment"), className: "text-[var(--brand-foreground-default)]" };
    if (item.status === "partial") return { text: t("credit_partly_paid"), className: "text-amber-600" };
    if (item.status === "cancelled") return { text: t("credit_st_cancelled"), className: "text-[var(--foreground-tertiary)]" };
    return null;
  };

  const handlePayNow = async () => {
    if (!next || paying) return;
    await pay(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setFolded((value) => !value)}
          className="flex w-full items-center gap-3 p-4 text-left"
        >
          <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--brand-background-subtle)]">
            {first?.product_image ? (
              <Image
                src={first.product_image}
                alt={title}
                width={56}
                height={56}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : (
              <MdCalendarMonth size={24} className="text-[var(--brand-foreground-default)]" />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="line-clamp-2 text-sm font-semibold text-[var(--foreground-primary)]">{title}</span>
            <span className="text-[13px] text-[var(--foreground-secondary)]">
              {detail.plan?.name ? `${detail.plan.name} · ` : ""}
              {t("credit_total_payable")} {money(detail.total_payable)}
            </span>
          </span>
          <MdKeyboardArrowDown
            size={22}
            className={`flex-shrink-0 text-[var(--foreground-secondary)] transition-transform ${folded ? "" : "rotate-180"}`}
          />
        </button>

        {!folded && (
          <div className="border-t border-[var(--border-subtle)] px-4 pb-4 pt-3">
            <div className="flex flex-col">
              {months.map((item, index) => {
                const status = statusText(item);
                const last = index === months.length - 1;
                const activeSellers = item.sellers.filter((seller) => Number(seller.amount) > 0);
                const sellers = item === next && activeSellers.length >= 2 ? activeSellers : [];
                return (
                  <div key={item.installment_no} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <Dot kind={dotKind(item)} />
                      {!last && (
                        <span
                          className={`w-0.5 flex-1 ${item.status === "paid" ? "bg-green-600" : "bg-[var(--border-default)]"}`}
                        />
                      )}
                    </div>
                    <div className={`flex min-w-0 flex-1 flex-col gap-1 ${last ? "" : "pb-4"}`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--foreground-primary)]">
                          {t("credit_installment")} {item.installment_no}
                        </span>
                        <span className="text-sm font-semibold text-[var(--foreground-primary)]">
                          {money(item.status === "paid" || item.status === "cancelled" ? item.amount : remainingOf(item))}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-[var(--foreground-tertiary)]">{creditDueText(item, t)}</span>
                        {status && <span className={`font-semibold ${status.className}`}>{status.text}</span>}
                      </div>
                      {sellers.map((seller) => (
                        <div
                          key={seller.seller_id}
                          className="flex justify-between text-xs text-[var(--foreground-secondary)]"
                        >
                          <span>{seller.seller_name || `${t("seller")} #${seller.seller_id}`}</span>
                          <span>{money(seller.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-3 text-sm">
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>{t("credit_order_total")}</span>
                <span>{money(detail.principal)}</span>
              </div>
              <div className="flex justify-between text-[var(--foreground-secondary)]">
                <span>{t("credit_fee")}</span>
                <span>{fee > 0 ? money(fee) : t("credit_no_fee")}</span>
              </div>
              <div className="flex justify-between font-bold text-[var(--foreground-primary)]">
                <span>{t("credit_total_payable")}</span>
                <span>{money(detail.total_payable)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {wasCancelled ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--surface-subtle)] p-4 text-sm font-semibold text-[var(--foreground-secondary)]">
          <MdInfoOutline size={20} />
          {t("credit_order_cancelled_note")}
        </div>
      ) : !next ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-green-50 p-4 text-sm font-semibold text-green-700">
          <MdCheckCircle size={20} />
          {t("credit_all_paid")}
        </div>
      ) : awaitingDelivery ? (
        <div className="flex items-center gap-3 rounded-2xl bg-[var(--surface-subtle)] p-4 text-sm text-[var(--foreground-secondary)]">
          <MdLocalShipping size={22} className="flex-shrink-0 text-[var(--brand-foreground-default)]" />
          {t("credit_pay_after_delivery")}
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--foreground-secondary)]">
              {t("payment_method")}
            </h3>
            <div className="flex items-center gap-3 rounded-xl border border-[var(--brand-foreground-default)] bg-[var(--brand-background-subtle)] p-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white">
                <CiWallet size={20} className="text-[var(--brand-foreground-default)]" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-bold text-[var(--foreground-primary)]">{t("wallet")}</span>
                <span className="text-xs text-[var(--foreground-tertiary)]">{money(balance)}</span>
                {next?.due_on_delivery && (
                  <span className="mt-0.5 text-xs text-[var(--foreground-secondary)]">{t("credit_pay_wallet_or_cash_hint")}</span>
                )}
              </span>
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-[var(--brand-foreground-default)]">
                <span className="h-2 w-2 rounded-full bg-[var(--brand-foreground-default)]" />
              </span>
            </div>
            {lowWallet && (
              <div className="flex flex-col items-start gap-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                <span>{t("credit_low_wallet")}</span>
                <button type="button" onClick={() => setRedeem(true)} className="underline">
                  {t("recharge_code_prompt")}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setOtherAmountOpen(true)}
              className="self-center text-sm font-medium text-[var(--brand-foreground-default)] underline"
            >
              {t("credit_pay_other_amount")}
            </button>
          </div>

          <div className="sticky bottom-0 -mx-1 flex items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--surface-default)] px-1 py-3">
            <span className="flex flex-col">
              <span className="text-xs text-[var(--foreground-tertiary)]">{t("credit_amount_due")}</span>
              <span className="text-xl font-extrabold text-[var(--foreground-primary)]">{money(amountDue)}</span>
            </span>
            <button
              type="button"
              disabled={paying}
              onClick={lowWallet ? () => setRecharge(true) : handlePayNow}
              className="flex min-w-[140px] items-center justify-center gap-2 rounded-lg bg-[var(--brand-foreground-default)] px-6 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {paying && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
              {lowWallet ? t("wallet_recharge") : t("pay_now")}
            </button>
          </div>
        </>
      )}

      <CreditPayModal
        installment={otherAmountOpen ? (next ?? null) : null}
        onClose={() => setOtherAmountOpen(false)}
        onReload={load}
      />
      <WalletBalanceModal
        addWalletModal={recharge}
        setAddWalletModal={setRecharge}
        prefillAmount={lowWallet ? Math.ceil(amountDue - balance) : null}
      />
      <RedeemCouponModal open={redeem} onOpenChange={setRedeem} />
    </div>
  );
};

export default CreditOrderInstallments;
