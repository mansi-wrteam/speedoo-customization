import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { MdClose, MdPictureAsPdf } from "react-icons/md";
import { t } from "@/utils/translation";
import * as api from "@/api/apiRoutes";
import type { CreditDocumentType } from "@/types/models";

const MAX_FILES = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const LIMIT_PATTERN = /^\d*(\.\d{0,2})?$/;
const SETTLED_CODES = ["credit_application_already_pending", "credit_account_already_exists"];
const DOCUMENT_TYPES: { value: CreditDocumentType; label: string }[] = [
  { value: "id_proof", label: "credit_doc_id_proof" },
  { value: "address_proof", label: "credit_doc_address_proof" },
  { value: "other", label: "credit_doc_other" },
];
const DEFAULT_TYPES: CreditDocumentType[] = ["id_proof", "address_proof"];

interface PickedDocument {
  file: File;
  type: CreditDocumentType;
  preview: string | null;
}

export interface CreditApplyFormProps {
  onSubmitted: () => void;
}

const CreditApplyForm = ({ onSubmitted }: CreditApplyFormProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<PickedDocument[]>([]);
  const [requestedLimit, setRequestedLimit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const previewsRef = useRef<string[]>([]);

  useEffect(
    () => () => {
      previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    const accepted: PickedDocument[] = [];
    for (const file of picked) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(t("credit_file_type_invalid"));
        continue;
      }
      if (file.size > MAX_SIZE) {
        toast.error(t("credit_file_too_large"));
        continue;
      }
      const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      if (preview) previewsRef.current.push(preview);
      accepted.push({ file, type: "other", preview });
    }
    if (documents.length + accepted.length > MAX_FILES) {
      toast.error(t("credit_max_files"));
    }
    setDocuments((prev) =>
      [...prev, ...accepted]
        .slice(0, MAX_FILES)
        .map((doc, index) => (index >= prev.length ? { ...doc, type: DEFAULT_TYPES[index] ?? "other" } : doc))
    );
  };

  const setType = (index: number, type: CreditDocumentType) =>
    setDocuments((prev) => prev.map((doc, i) => (i === index ? { ...doc, type } : doc)));

  const removeDocument = (index: number) => setDocuments((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (documents.length === 0) {
      toast.error(t("credit_min_files"));
      return;
    }
    setSubmitting(true);
    try {
      const limit = Number(requestedLimit);
      const response = await api.applyForCredit({
        documents: documents.map((doc) => doc.file),
        documentTypes: documents.map((doc) => doc.type),
        requestedLimit: requestedLimit.trim() && limit > 0 ? limit.toFixed(2) : undefined,
      });
      if (response.status == 1) {
        toast.success(t("credit_application_submitted"));
        onSubmitted();
      } else {
        toast.error(response.message);
        if (response.code && SETTLED_CODES.includes(response.code)) onSubmitted();
      }
    } catch (error) {
      console.log("Error", error);
      toast.error(t("something_went_wrong"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4">
      <p className="text-sm text-[var(--foreground-secondary)]">{t("credit_apply_desc")}</p>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-[var(--foreground-primary)]">{t("credit_documents")}</span>
        <span className="text-xs text-[var(--foreground-secondary)]">{t("credit_document_hint")}</span>
        {documents.map((doc, index) => (
          <div
            key={`${doc.file.name}-${index}`}
            className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] p-2"
          >
            <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--surface-subtle)]">
              {doc.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={doc.preview} alt={doc.file.name} className="h-full w-full object-cover" />
              ) : (
                <MdPictureAsPdf size={28} className="text-red-600" />
              )}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="truncate text-sm text-[var(--foreground-primary)]">{doc.file.name}</span>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setType(index, option.value)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      doc.type === option.value
                        ? "border-[var(--brand-foreground-default)] bg-[var(--brand-background-subtle)] text-[var(--brand-foreground-default)]"
                        : "border-[var(--border-subtle)] text-[var(--foreground-secondary)]"
                    }`}
                  >
                    {t(option.label)}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => removeDocument(index)}
              aria-label={t("remove")}
              className="rounded-full p-1 text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)]"
            >
              <MdClose size={18} />
            </button>
          </div>
        ))}
        {documents.length < MAX_FILES && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="self-start rounded-lg border border-dashed border-[var(--border-subtle)] px-4 py-2 text-sm text-[var(--brand-foreground-default)]"
          >
            {t("credit_add_document")}
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.pdf"
          onChange={handleFiles}
          className="hidden"
        />
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-[var(--foreground-primary)]">{t("credit_requested_limit")}</span>
        <input
          type="text"
          inputMode="decimal"
          value={requestedLimit}
          onChange={(event) => LIMIT_PATTERN.test(event.target.value) && setRequestedLimit(event.target.value)}
          className="rounded-lg border border-[var(--border-subtle)] bg-transparent p-2"
        />
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-[var(--brand-foreground-default)] px-6 py-2 text-white disabled:opacity-50"
      >
        {submitting ? t("loading") : t("credit_submit_application")}
      </button>
    </form>
  );
};

export default CreditApplyForm;
