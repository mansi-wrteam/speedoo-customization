import React from "react";
import Image from "next/image";
import { MdCalendarMonth, MdChevronRight } from "react-icons/md";
import { t } from "@/utils/translation";
import { creditDueText, installmentRemaining } from "@/utils/credit";
import type { MonthlyInstallment } from "@/types/models";
import { useMoney } from "./useMoney";

export interface InstallmentCardProps {
  item: MonthlyInstallment;
  onOpen: (orderId: MonthlyInstallment["order_id"]) => void;
}

const InstallmentCard = ({ item, onOpen }: InstallmentCardProps) => {
  const money = useMoney();
  const remaining = Number(item.remaining ?? installmentRemaining(item.amount, item.paid_amount));
  const extra = (item.items_count ?? 0) > 1 ? ` + ${(item.items_count ?? 1) - 1} ${t("credit_more_items")}` : "";
  const title = item.product_name ? `${item.product_name}${extra}` : `${t("order")} #${item.order_id}`;
  const total = item.installments_total ?? 0;

  const line =
    item.status === "overdue"
      ? { text: `${t("credit_overdue")} · ${money(remaining)}`, className: "text-red-600" }
      : item.status === "paid"
        ? { text: `${t("credit_paid")} · ${money(item.amount)}`, className: "text-green-600" }
        : item.status === "cancelled"
          ? { text: t("credit_st_cancelled"), className: "text-[var(--foreground-tertiary)]" }
          : {
              text: `${item.due_date ? `${t("credit_due_on")} ` : ""}${creditDueText(item, t)} · ${money(remaining)}`,
              className: "text-[var(--foreground-secondary)]",
            };

  return (
    <button
      type="button"
      onClick={() => onOpen(item.order_id)}
      className="flex w-full items-center gap-3 py-3 text-left"
    >
      <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--brand-background-subtle)]">
        {item.product_image ? (
          <Image
            src={item.product_image}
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
        <span className={`text-[13px] ${line.className}`}>{line.text}</span>
        {total > 0 && (
          <span className="text-xs text-[var(--foreground-tertiary)]">
            {t("credit_paid_of")
              .replace("{paid}", String(item.installments_paid ?? 0))
              .replace("{total}", String(total))}
          </span>
        )}
      </span>
      <MdChevronRight size={22} className="flex-shrink-0 text-[var(--foreground-tertiary)]" />
    </button>
  );
};

export default InstallmentCard;
