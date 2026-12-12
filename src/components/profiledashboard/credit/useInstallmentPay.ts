import { useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import type { AxiosError } from "axios";
import { t } from "@/utils/translation";
import * as api from "@/api/apiRoutes";
import { setCurrentUser } from "@/redux/slices/userSlice";
import type { AppDispatch } from "@/redux/hooks";
import type { RootState } from "@/types/state";
import type { ApiResponse } from "@/types/api";
import type { MonthlyInstallment } from "@/types/models";

const RELOAD_CODES = [
  "earlier_installment_unpaid",
  "cash_payment_pending",
  "installment_already_paid",
  "installment_not_found",
  "invalid_installment_amount",
  "order_not_delivered",
];

export interface UseInstallmentPayOptions {
  /** The page should reload (after a payment, or an error that means its data is stale). */
  onReload: () => void;
}

/** `amount` omitted pays the whole month. Resolves true when the modal that called it should close. */
export const useInstallmentPay = ({ onReload }: UseInstallmentPayOptions) => {
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((state: RootState) => state.User.user);
  const [paying, setPaying] = useState(false);
  const payingRef = useRef(false);
  const keyRef = useRef<{ signature: string; key: string } | null>(null);

  const refreshWallet = async () => {
    try {
      const response = await api.getUser();
      dispatch(setCurrentUser({ data: response.user }));
    } catch (error) {
      console.log("Error", error);
    }
  };

  const pay = async (installment: MonthlyInstallment, amount?: number): Promise<boolean> => {
    if (payingRef.current) return false;
    const signature = `${installment.order_id}-${installment.installment_no}-${amount ?? "full"}`;
    if (keyRef.current?.signature !== signature) {
      keyRef.current = { signature, key: crypto.randomUUID() };
    }
    payingRef.current = true;
    setPaying(true);
    try {
      const response = await api.payInstallmentWithWallet({
        orderId: installment.order_id,
        installmentNo: installment.installment_no,
        amount: amount !== undefined ? amount.toFixed(2) : undefined,
        idempotencyKey: keyRef.current.key,
      });
      if (response.status == 1) {
        keyRef.current = null;
        if (user) dispatch(setCurrentUser({ data: { ...user, balance: Number(response.data.wallet_balance) } }));
        const receipt = response.data.payment.receipt_no;
        toast.success(`${t("credit_payment_done")}${receipt ? ` ${t("credit_receipt_no")} ${receipt}` : ""}`);
        onReload();
        return true;
      }
      toast.error(response.message);
      if (response.code === "insufficient_wallet_balance") {
        refreshWallet();
      } else if (response.code === "idempotency_key_reused") {
        keyRef.current = null;
      } else if (response.code && RELOAD_CODES.includes(response.code)) {
        keyRef.current = null;
        onReload();
        return true;
      }
      return false;
    } catch (error) {
      console.log("Error", error);
      const failure = error as AxiosError<Partial<ApiResponse>>;
      toast.error(
        failure.response?.status === 429
          ? t("credit_wait_retry")
          : failure.response?.data?.message || t("something_went_wrong")
      );
      return false;
    } finally {
      payingRef.current = false;
      setPaying(false);
    }
  };

  return { pay, paying };
};
