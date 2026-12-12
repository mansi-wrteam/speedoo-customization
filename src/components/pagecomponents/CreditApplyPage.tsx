import React from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { t } from "@/utils/translation";
import { isRtl } from "@/lib/utils";
import { useLocalizedRouter } from "@/utils/localizedNav";
import withAuth from "@/checkauth/CheckAuth";
import Layout from "../layout/Layout";
import CreditApplyForm from "../profiledashboard/credit/CreditApplyForm";

const CreditApplyPage = () => {
  const { push, replace } = useLocalizedRouter();
  const Back = isRtl() ? FaChevronRight : FaChevronLeft;
  const toWalletCredit = () => replace("/profile/wallet-credit");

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
            <CreditApplyForm onSubmitted={toWalletCredit} />
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default withAuth(CreditApplyPage);
