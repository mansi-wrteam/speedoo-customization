import React, { useEffect, useState } from "react";
import { MdCreditCard } from "react-icons/md";
import { KigenRadio } from "@/components/common/KigenControls";
import { t } from "@/utils/translation";
import * as api from "@/api/apiRoutes";
import { formatDate } from "@/utils/helperFunction";
import { blockedReasonKey, CREDIT_NOT_AVAILABLE_CODE } from "@/utils/credit";
import { toast } from "react-toastify";
import { useMoney } from "@/components/profiledashboard/credit/useMoney";
import type { Id } from "@/types/common";
import type { CreditPlansData, CreditQuoteData } from "@/types/models";

export interface CreditQuoteState {
  quote: CreditQuoteData | null;
  loading: boolean;
}

export interface CreditPaymentOptionProps {
  /** Checkout final total incl. delivery and charges. */
  amount: number;
  selected: boolean;
  onSelect: () => void;
  planId: Id | null;
  onPlanChange: (planId: Id | null) => void;
  onQuoteChange: (state: CreditQuoteState) => void;
  /** Change to reload the plans. */
  refreshKey?: number;
  /** Credit was switched off for the module while the customer was at checkout. */
  onUnavailable?: () => void;
}

const CreditPaymentOption = ({
  amount,
  selected,
  onSelect,
  planId,
  onPlanChange,
  onQuoteChange,
  refreshKey = 0,
  onUnavailable,
}: CreditPaymentOptionProps) => {
  const money = useMoney();
  const [data, setData] = useState<CreditPlansData | null>(null);
  const [quote, setQuote] = useState<CreditQuoteData | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    if (!(amount > 0)) return;
    let cancelled = false;
    api
      .getCreditPlans({ amount })
      .then((response) => {
        if (cancelled) return;
        setData(response.status == 1 ? response.data : null);
      })
      .catch((error) => {
        console.log("Error", error);
        if (!cancelled) setData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [amount, refreshKey]);

  useEffect(() => {
    if (!selected || planId == null || !(amount > 0)) {
      setQuote(null);
      setQuoteError(null);
      onQuoteChange({ quote: null, loading: false });
      return;
    }
    let cancelled = false;
    setQuoteError(null);
    onQuoteChange({ quote: null, loading: true });
    api
      .getCreditQuote({ installmentPlanId: planId, amount })
      .then((response) => {
        if (cancelled) return;
        if (
          response.status != 1 &&
          response.code === CREDIT_NOT_AVAILABLE_CODE
        ) {
          toast.error(response.message);
          onUnavailable?.();
        } else if (response.status != 1) {
          setQuoteError(response.message || t("credit_purchase_blocked"));
        }
        const next = response.status == 1 ? response.data : null;
        setQuote(next);
        onQuoteChange({ quote: next, loading: false });
      })
      .catch((error) => {
        console.log("Error", error);
        if (cancelled) return;
        setQuote(null);
        onQuoteChange({ quote: null, loading: false });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, planId, amount]);

  // A plan that stops covering the cart (items changed) must not stay selected.
  useEffect(() => {
    if (
      data &&
      planId != null &&
      !data.plans.some((plan) => String(plan.id) === String(planId))
    ) {
      onPlanChange(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const blockedKey = data
    ? blockedReasonKey(data.purchase_blocked_reason)
    : null;
  const visible =
    !!data &&
    data.purchase_blocked_reason !== "credit_account_not_found" &&
    !(data.plans.length === 0 && !blockedKey);

  if (!data || !visible) return null;
  const disabled = Boolean(blockedKey) || data.plans.length === 0;

  return (
    <>
      <div
        className={`overflow-hidden mb-3 rounded-xl outline outline-1 -outline-offset-1 ${
          selected
            ? "bg-[var(--brand-background-subtle)] outline-[var(--brand-foreground-default)]"
            : "outline-[var(--border-default)]"
        } ${disabled ? "opacity-60" : ""}`}
      >
        <label
          data-method="Credit"
          className={`flex items-center gap-3 px-3 py-3 transition-colors ${
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          }`}
        >
          <KigenRadio
            name="drawer_payment_method"
            checked={selected}
            disabled={disabled}
            onChange={() => !disabled && onSelect()}
          />
          <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)]">
            <MdCreditCard
              size={20}
              className="text-[var(--brand-foreground-default)]"
            />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[13px] font-bold text-[var(--foreground-primary)]">
              {t("credit_payment_label")}
            </span>
            <span className="truncate text-[11.5px] text-[var(--foreground-tertiary)]">
              {blockedKey
                ? t(blockedKey)
                : `${t("credit_available")} ${money(data.available_credit)}`}
            </span>
          </span>
        </label>

        {selected && !disabled && (
          <div className="flex flex-col gap-2 px-3 pb-3 ps-12">
            <span className="text-[11.5px] font-bold text-[var(--foreground-secondary)]">
              {t("credit_choose_plan")}
            </span>
            {data.plans.map((plan) => (
              <label
                key={plan.id}
                className="flex cursor-pointer items-start gap-2 rounded-lg border border-[var(--border-subtle)] p-2"
              >
                <KigenRadio
                  name="credit_plan"
                  checked={String(planId) === String(plan.id)}
                  onChange={() => onPlanChange(plan.id)}
                />
                <span className="flex min-w-0 flex-1 flex-col text-[12px] text-[var(--foreground-primary)]">
                  <b>{plan.name}</b>
                  {plan.quote && (
                    <span className="text-[var(--foreground-tertiary)]">
                      {plan.quote.schedule.length} ×{" "}
                      {money(plan.quote.schedule[0]?.amount)} ·{" "}
                      {t("credit_fee")} {money(plan.quote.fee)} ·{" "}
                      {t("credit_total_payable")}{" "}
                      {money(plan.quote.total_payable)}
                    </span>
                  )}
                </span>
              </label>
            ))}

            {quoteError && (
              <p className="rounded-lg bg-[var(--surface-subtle)] p-2 text-[12px] font-semibold text-[var(--status-error-default)]">
                {quoteError}
              </p>
            )}

            {quote && (
              <div className="flex flex-col gap-1 rounded-lg bg-[var(--surface-subtle)] p-2 text-[12px]">
                {quote.schedule.map((item) => (
                  <div
                    key={item.installment_no}
                    className="flex justify-between"
                  >
                    <span>
                      {t("credit_installment")} {item.installment_no} ·{" "}
                      {formatDate(item.due_date)}
                    </span>
                    <b>{money(item.amount)}</b>
                  </div>
                ))}
                {!quote.within_limit && (
                  <p className="mt-1 font-semibold text-[var(--status-error-default)]">
                    {t("insufficient_credit_limit")} ({t("credit_available")}{" "}
                    {money(quote.available_credit)})
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};

export default CreditPaymentOption;
