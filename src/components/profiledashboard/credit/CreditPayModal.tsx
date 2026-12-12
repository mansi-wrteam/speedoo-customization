import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { t } from "@/utils/translation";
import { creditDueText, installmentRemaining } from "@/utils/credit";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import WalletBalanceModal from "@/components/profiledashboard/wallet/WalletBalanceModal";
import RedeemCouponModal from "@/components/profiledashboard/coupon/RedeemCouponModal";
import type { RootState } from "@/types/state";
import type { MonthlyInstallment } from "@/types/models";
import { useMoney } from "./useMoney";
import { useInstallmentPay } from "./useInstallmentPay";

export interface CreditPayModalProps {
  installment: MonthlyInstallment | null;
  onClose: () => void;
  onReload: () => void;
}

const AMOUNT_PATTERN = /^\d*(\.\d{0,2})?$/;

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between text-sm">
    <span className="text-[var(--foreground-secondary)]">{label}</span>
    <b className="text-[var(--foreground-primary)]">{value}</b>
  </div>
);

const CreditPayModal = ({ installment, onClose, onReload }: CreditPayModalProps) => {
  const money = useMoney();
  const balance = Number(useSelector((state: RootState) => state.User.user?.balance) ?? 0);
  const [amount, setAmount] = useState("");
  const [recharge, setRecharge] = useState(false);
  const [redeem, setRedeem] = useState(false);
  const { pay, paying } = useInstallmentPay({ onReload });

  const remaining = installment
    ? Number(installment.remaining ?? installmentRemaining(installment.amount, installment.paid_amount))
    : 0;

  useEffect(() => {
    setAmount(installment ? remaining.toFixed(2) : "");
  }, [installment, remaining]);

  const value = Number(amount);
  const invalid = !(value > 0) || value > remaining;
  const lowWallet = !invalid && value > balance;

  const handlePay = async () => {
    if (!installment) return;
    if (invalid) {
      toast.error(t("credit_invalid_amount"));
      return;
    }
    const done = await pay(installment, value < remaining ? value : undefined);
    if (done) onClose();
  };

  return (
    <>
      <Dialog open={!!installment} onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          aria-describedby="creditPayModal"
          className="w-full max-w-[480px] gap-0 overflow-hidden rounded-2xl border-0 bg-[var(--background-subtle)] p-0"
        >
          <DialogHeader className="space-y-0 border-b border-[var(--border-subtle)] p-4">
            <DialogTitle>{t("credit_pay_installment")}</DialogTitle>
          </DialogHeader>
          {installment && (
            <div className="flex flex-col gap-3 p-4">
              <Line label={t("credit_installment")} value={`#${installment.installment_no}`} />
              {installment.due_date && <Line label={t("credit_due_on")} value={creditDueText(installment, t)} />}
              <Line label={t("credit_amount_due")} value={money(remaining)} />
              <Line label={t("walletBalance")} value={money(balance)} />
              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium">{t("credit_amount_to_pay")}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => AMOUNT_PATTERN.test(event.target.value) && setAmount(event.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-transparent p-2"
                />
              </label>
              {amount !== "" && invalid && (
                <p className="text-xs text-red-600">{t("credit_invalid_amount")}</p>
              )}
              {lowWallet && (
                <div className="flex flex-col items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  <span>{t("credit_low_wallet")}</span>
                  <button type="button" onClick={() => setRedeem(true)} className="underline">
                    {t("recharge_code_prompt")}
                  </button>
                </div>
              )}
              {lowWallet ? (
                <button
                  type="button"
                  onClick={() => setRecharge(true)}
                  className="rounded-lg bg-[var(--brand-foreground-default)] px-6 py-2 text-white"
                >
                  {t("wallet_recharge")}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={paying || invalid}
                  onClick={handlePay}
                  className="rounded-lg bg-[var(--brand-foreground-default)] px-6 py-2 text-white disabled:opacity-50"
                >
                  {paying ? t("loading") : t("credit_pay_from_wallet")}
                </button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <WalletBalanceModal
        addWalletModal={recharge}
        setAddWalletModal={setRecharge}
        prefillAmount={lowWallet ? Math.ceil(value - balance) : null}
      />
      <RedeemCouponModal open={redeem} onOpenChange={setRedeem} />
    </>
  );
};

export default CreditPayModal;
