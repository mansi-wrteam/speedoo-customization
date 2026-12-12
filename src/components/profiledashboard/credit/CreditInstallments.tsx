import React, { useCallback, useEffect, useState } from "react";
import { t } from "@/utils/translation";
import * as api from "@/api/apiRoutes";
import CardSkeleton from "@/components/skeleton/CardSkeleton";
import type { Id } from "@/types/common";
import type { InstallmentStatus, MonthlyInstallment } from "@/types/models";
import InstallmentCard from "./InstallmentCard";

type Filter = Extract<InstallmentStatus, "overdue" | "paid"> | "upcoming" | "all";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "upcoming", label: "credit_upcoming" },
  { id: "overdue", label: "credit_overdue" },
  { id: "paid", label: "credit_paid" },
  { id: "all", label: "all" },
];
const PAGE_SIZE = 10;

export interface CreditInstallmentsProps {
  onOpenOrder: (orderId: Id) => void;
  initialFilter?: Filter;
}

const CreditInstallments = ({ onOpenOrder, initialFilter = "upcoming" }: CreditInstallmentsProps) => {
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [items, setItems] = useState<MonthlyInstallment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);

  const fetchPage = useCallback(async (nextFilter: Filter, nextPage: number) => {
    if (nextPage === 1) setLoading(true);
    else setLoadingMore(true);
    setFailed(false);
    try {
      const response = await api.getCreditInstallments({
        status: nextFilter === "all" ? undefined : nextFilter,
        perOrder: nextFilter === "upcoming" || nextFilter === "overdue",
        page: nextPage,
        limit: PAGE_SIZE,
      });
      if (response.status == 1) {
        setItems((prev) => {
          if (nextPage === 1) return response.data;
          const seen = new Set(prev.map((item) => `${item.order_id}-${item.installment_no}`));
          return [...prev, ...response.data.filter((item) => !seen.has(`${item.order_id}-${item.installment_no}`))];
        });
        setTotal(response.total ?? 0);
        setPage(nextPage);
      } else {
        if (nextPage === 1) setItems([]);
        setFailed(true);
      }
    } catch (error) {
      console.log("Error", error);
      setFailed(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchPage(filter, 1);
  }, [filter, fetchPage]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === item.id
                ? "border-[var(--brand-foreground-default)] bg-[var(--brand-background-subtle)] text-[var(--brand-foreground-default)]"
                : "border-[var(--border-subtle)] text-[var(--foreground-secondary)]"
            }`}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      {loading ? (
        <CardSkeleton height={200} />
      ) : failed && items.length === 0 ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_load_failed")}</p>
          <button type="button" onClick={() => fetchPage(filter, 1)} className="text-sm text-[var(--brand-foreground-default)] underline">
            {t("retry")}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-[var(--foreground-primary)]">{t("credit_no_installments")}</p>
          <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_no_installments_description")}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col divide-y divide-[var(--border-subtle)]">
            {items.map((item) => (
              <InstallmentCard key={`${item.order_id}-${item.installment_no}`} item={item} onOpen={onOpenOrder} />
            ))}
          </div>
          {page * PAGE_SIZE < total && (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => fetchPage(filter, page + 1)}
                className="rounded-lg bg-[var(--button-secondary-background-default)] px-4 py-2 text-base font-medium text-[var(--button-secondary-foreground-default)] disabled:opacity-50"
              >
                {loadingMore ? t("loading") : t("load_more")}
              </button>
            </div>
          )}
        </>
      )}
      <p className="text-xs text-[var(--foreground-secondary)]">{t("credit_cash_note")}</p>
    </div>
  );
};

export default CreditInstallments;
