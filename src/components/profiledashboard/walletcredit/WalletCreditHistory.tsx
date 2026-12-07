import React, { useState } from "react";
import { t } from "@/utils/translation";
import ActivityList from "./ActivityList";
import type { CustomerActivityType } from "@/types/models";

type Filter = CustomerActivityType;

export interface WalletCreditHistoryProps {
  /** Credit lists are only shown to users with an approved credit account. */
  showCredit: boolean;
}

const WalletCreditHistory = ({ showCredit }: WalletCreditHistoryProps) => {
  const [filter, setFilter] = useState<Filter>("all");

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: t("all") },
    { id: "wallet", label: t("wallet") },
    ...(showCredit
      ? [
          { id: "credit" as const, label: t("credit") },
          { id: "repayment" as const, label: t("credit_payments") },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] p-4">
      <h3 className="text-base font-medium text-[var(--foreground-primary)]">{t("history")}</h3>
      {showCredit && (
        <div className="-me-4 flex gap-2 overflow-x-auto pe-4">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm ${
                filter === item.id
                  ? "border-[var(--brand-foreground-default)] bg-[var(--brand-background-subtle)] text-[var(--brand-foreground-default)]"
                  : "border-[var(--border-subtle)] text-[var(--foreground-secondary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <ActivityList type={showCredit ? filter : "wallet"} />
    </div>
  );
};

export default WalletCreditHistory;
