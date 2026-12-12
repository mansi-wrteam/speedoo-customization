import React, { useEffect, useRef } from "react";
import { MdHourglassTop, MdHighlightOff } from "react-icons/md";
import { t } from "@/utils/translation";
import { LocalizedLink } from "@/utils/localizedNav";
import * as api from "@/api/apiRoutes";
import { formatCreditDate } from "@/utils/credit";
import type { CreditApplication as CreditApplicationModel, CreditDocument, CreditStatusData } from "@/types/models";
import { useMoney } from "./useMoney";

const DOC_LABEL: Record<string, string> = {
  id_proof: "credit_doc_id_proof",
  address_proof: "credit_doc_address_proof",
  other: "credit_doc_other",
};
const FRESH_SECONDS = 30;

const secondsSince = (start: number) => (Date.now() - start) / 1000;

const ApplyButton = ({ label }: { label: string }) => (
  <LocalizedLink
    href="/credit-apply"
    className="self-start rounded-lg bg-[var(--brand-foreground-default)] px-6 py-2 text-white"
  >
    {label}
  </LocalizedLink>
);

const Line = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between gap-3 text-sm">
    <span className="text-[var(--foreground-secondary)]">{label}</span>
    <span className="text-end font-medium text-[var(--foreground-primary)]">{value}</span>
  </div>
);

const ApplicationDetails = ({ application }: { application: CreditApplicationModel }) => {
  const money = useMoney();
  const loadedAt = useRef(0);

  useEffect(() => {
    loadedAt.current = Date.now();
  }, [application]);

  const openDocument = async (event: React.MouseEvent, doc: CreditDocument, index: number) => {
    if ((doc.expires_in ?? Infinity) - secondsSince(loadedAt.current) >= FRESH_SECONDS) return;
    event.preventDefault();
    const tab = window.open("", "_blank");
    try {
      const response = await api.getCreditStatus();
      const url = response.status == 1 ? response.data.application?.documents?.[index]?.url : null;
      if (url && tab) tab.location.href = url;
      else tab?.close();
    } catch (error) {
      console.log("Error", error);
      tab?.close();
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] p-3">
      <h4 className="text-sm font-bold text-[var(--foreground-primary)]">{t("credit_application_details")}</h4>
      {application.requested_limit != null && (
        <Line label={t("credit_requested_limit_label")} value={money(application.requested_limit)} />
      )}
      {application.created_at && <Line label={t("credit_submitted_on")} value={formatCreditDate(application.created_at)} />}
      {application.reviewed_at && <Line label={t("credit_reviewed_on")} value={formatCreditDate(application.reviewed_at)} />}
      {application.documents?.length ? (
        <div className="flex flex-col gap-1">
          <span className="text-sm text-[var(--foreground-secondary)]">{t("credit_documents")}</span>
          {application.documents.map((doc, index) => (
            <a
              key={`${doc.url}-${index}`}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => openDocument(event, doc, index)}
              className="text-sm text-[var(--brand-foreground-default)] underline"
            >
              {t(DOC_LABEL[doc.type] ?? "credit_doc_other")}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export interface CreditApplicationProps {
  data: CreditStatusData;
}

const CreditApplication = ({ data }: CreditApplicationProps) => {
  const { credit_status: status, application } = data;

  if (status === "pending") {
    return (
      <div className="flex flex-col items-center gap-2 p-6 text-center">
        <MdHourglassTop size={36} className="text-[var(--brand-foreground-default)]" />
        <h3 className="text-lg font-medium text-[var(--foreground-primary)]">{t("credit_under_review")}</h3>
        <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_under_review_desc")}</p>
        {application?.created_at && (
          <p className="text-xs text-[var(--foreground-tertiary)]">
            {t("credit_submitted_on")} {formatCreditDate(application.created_at)}
          </p>
        )}
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <MdHighlightOff size={36} className="text-red-600" />
          <h3 className="text-lg font-medium text-[var(--foreground-primary)]">{t("credit_not_approved_title")}</h3>
          <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_not_approved_desc")}</p>
          {application?.admin_note && (
            <p className="text-sm text-red-700">
              {t("credit_reason")}: {application.admin_note}
            </p>
          )}
        </div>
        {application && <ApplicationDetails application={application} />}
        {data.can_apply && <ApplyButton label={t("credit_apply_again")} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <h3 className="text-lg font-medium text-[var(--foreground-primary)]">{t("credit_intro_title")}</h3>
      <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_intro_desc")}</p>
      {data.can_apply && <ApplyButton label={t("credit_apply_title")} />}
    </div>
  );
};

export default CreditApplication;
