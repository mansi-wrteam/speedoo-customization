import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { MdRefresh } from "react-icons/md";
import { t } from "@/utils/translation";
import { useLocalizedRouter } from "@/utils/localizedNav";
import { useAppSelector } from "@/redux/hooks";
import { blockedReasonKey, SHOWN_BLOCKED_REASONS } from "@/utils/credit";
import { useRefreshUser } from "@/utils/useRefreshUser";
import * as api from "@/api/apiRoutes";
import CardSkeleton from "@/components/skeleton/CardSkeleton";
import type { CreditStatusData } from "@/types/models";
import CreditApplication from "../credit/CreditApplication";
import CreditDashboard from "../credit/CreditDashboard";
import CreditInstallments from "../credit/CreditInstallments";
import WalletCard from "./WalletCard";
import CreditSummaryCard from "./CreditSummaryCard";
import WalletCreditHistory from "./WalletCreditHistory";

const WalletCredit = () => {
  const refreshUser = useRefreshUser();
  const { query, replace, push } = useLocalizedRouter();
  const activeModuleId = useAppSelector((state) => state.Module.activeModuleId);
  const orderIdParam = typeof query?.order_id === "string" ? query.order_id : undefined;
  const [data, setData] = useState<CreditStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [showInstallments, setShowInstallments] = useState(false);
  const [installmentsFilter, setInstallmentsFilter] = useState<"upcoming" | "overdue">("upcoming");
  const hasDataRef = useRef(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.getCreditStatus();
      if (response.status == 1) {
        hasDataRef.current = true;
        setData(response.data);
      } else if (hasDataRef.current) {
        toast.error(response.message || t("credit_load_failed"));
      } else {
        setFailed(true);
      }
    } catch (error) {
      console.log("Error", error);
      if (hasDataRef.current) toast.error(t("credit_load_failed"));
      else setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const lastModuleRef = useRef(activeModuleId);
  useEffect(() => {
    if (lastModuleRef.current !== activeModuleId) {
      lastModuleRef.current = activeModuleId;
      hasDataRef.current = false;
      setData(null);
      setShowInstallments(false);
      setRefreshKey((key) => key + 1);
    }
    fetchStatus();
  }, [fetchStatus, activeModuleId]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (orderIdParam) replace(`/credit-order/${encodeURIComponent(orderIdParam)}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIdParam]);

  const openOrder = (orderId: string | number) => push(`/credit-order/${orderId}`);

  const handleRefresh = () => {
    refreshUser();
    fetchStatus();
    setRefreshKey((key) => key + 1);
  };

  const walletOnly = data?.credit_enabled === false;
  const approved = !walletOnly && data?.credit_status === "approved" && !!data?.account;
  const blockedKey =
    data && SHOWN_BLOCKED_REASONS.includes(data.purchase_blocked_reason ?? "")
      ? blockedReasonKey(data.purchase_blocked_reason)
      : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-xl font-medium leading-7 text-[var(--foreground-primary)]">
            {walletOnly ? t("wallet") : t("wallet_and_credit")}
          </h2>
          {!walletOnly && <p className="text-sm text-[var(--foreground-secondary)]">{t("wallet_and_credit_desc")}</p>}
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          aria-label={t("credit_refresh")}
          title={t("credit_refresh")}
          className="rounded-full p-2 text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
        >
          <MdRefresh size={22} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${approved ? "sm:grid-cols-2" : ""}`}>
        <WalletCard />
        {loading ? (
          <CardSkeleton height={180} />
        ) : approved && data?.account ? (
          <CreditSummaryCard account={data.account} />
        ) : null}
      </div>

      {approved && blockedKey && !walletOnly && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{t(blockedKey)}</div>}

      {!loading && !walletOnly && (failed || !data) && (
        <div className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--border-subtle)] p-4">
          <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_load_failed")}</p>
          <button type="button" onClick={fetchStatus} className="text-sm text-[var(--brand-foreground-default)] underline">
            {t("retry")}
          </button>
        </div>
      )}

      {!loading && data && !approved && !walletOnly && (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
          <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4 text-base font-medium text-[var(--foreground-primary)]">
            {t("credit")}
          </div>
          <CreditApplication data={data} />
        </div>
      )}

      {approved && showInstallments && (
        <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-medium text-[var(--foreground-primary)]">{t("credit_installments")}</h3>
            <button
              type="button"
              onClick={() => setShowInstallments(false)}
              className="text-sm text-[var(--brand-foreground-default)] underline"
            >
              {t("back")}
            </button>
          </div>
          <CreditInstallments key={`${refreshKey}-${installmentsFilter}`} onOpenOrder={openOrder} initialFilter={installmentsFilter} />
        </div>
      )}

      {approved && !showInstallments && (
        <CreditDashboard
          key={`dash-${refreshKey}`}
          onOpenOrder={openOrder}
          onSeeAll={() => {
            setInstallmentsFilter("upcoming");
            setShowInstallments(true);
          }}
          onSeeOverdue={() => {
            setInstallmentsFilter("overdue");
            setShowInstallments(true);
          }}
        />
      )}

      {!loading && !showInstallments && <WalletCreditHistory key={`hist-${refreshKey}`} showCredit={approved} />}
    </div>
  );
};

export default WalletCredit;
