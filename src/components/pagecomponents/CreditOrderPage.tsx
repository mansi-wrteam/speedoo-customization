import React from "react";
import { useRouter } from "next/router";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { t } from "@/utils/translation";
import { isRtl } from "@/lib/utils";
import withAuth from "@/checkauth/CheckAuth";
import Layout from "../layout/Layout";
import CreditOrderInstallments from "../profiledashboard/credit/CreditOrderInstallments";

const CreditOrderPage = () => {
  const router = useRouter();
  const orderId = typeof router.query.orderid === "string" ? router.query.orderid : null;
  const Back = isRtl() ? FaChevronRight : FaChevronLeft;

  return (
    <Layout>
      <section className="container px-2">
        <div className="mx-auto my-8 flex max-w-xl flex-col gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label={t("back")}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)]"
            >
              <Back size={14} />
            </button>
            <h1 className="text-xl font-medium text-[var(--foreground-primary)]">
              {t("order")} #{orderId}
            </h1>
          </div>
          {orderId && <CreditOrderInstallments orderId={orderId} />}
        </div>
      </section>
    </Layout>
  );
};

export default withAuth(CreditOrderPage);
