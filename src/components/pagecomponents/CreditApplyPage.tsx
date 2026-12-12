import React, { useEffect, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { t } from "@/utils/translation";
import { isRtl } from "@/lib/utils";
import { useLocalizedRouter } from "@/utils/localizedNav";
import * as api from "@/api/apiRoutes";
import CardSkeleton from "../skeleton/CardSkeleton";
import withAuth from "@/checkauth/CheckAuth";
import Layout from "../layout/Layout";
import CreditApplyForm from "../profiledashboard/credit/CreditApplyForm";

const CreditApplyPage = () => {
  const { push, replace } = useLocalizedRouter();
  const Back = isRtl() ? FaChevronRight : FaChevronLeft;
  const toWalletCredit = () => replace("/profile/wallet-credit");
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getCreditStatus()
      .then((response) => {
        if (cancelled) return;
        if (response.status == 1 && response.data.can_apply && response.data.credit_enabled !== false) {
          setAllowed(true);
        } else {
          replace("/profile/wallet-credit");
        }
      })
      .catch((error) => {
        console.log("Error", error);
        if (!cancelled) replace("/profile/wallet-credit");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Layout>
      <section className="container px-2">
        <div className="mx-auto my-8 flex max-w-xl flex-col gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => push("/profile/wallet-credit")}
              aria-label={t("back")}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)]"
            >
              <Back size={14} />
            </button>
            <h1 className="text-xl font-medium text-[var(--foreground-primary)]">{t("credit_apply_title")}</h1>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)]">
            {allowed ? <CreditApplyForm onSubmitted={toWalletCredit} /> : <CardSkeleton height={320} />}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default withAuth(CreditApplyPage);
