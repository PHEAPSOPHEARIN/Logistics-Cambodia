"use client";

import { useLocale, useT } from "@/components/i18n/locale-context";
import { useState } from "react";
import { Badge, controlClass, ErrorText, Modal } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/errors";
import { dateLocale } from "@/lib/i18n/translate";
import type { Application } from "@/lib/types";
import { applicationResource, reviewApplication, type ReviewResult } from "@/requests/application";
import { optionSources } from "@/requests/option";

const SOURCES = toOptions(["facebook", "tiktok", "referral", "walk_in", "google", "other"]);

function Review({ application, refresh }: { application: Application; refresh: () => void }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Kept here because the list refreshes (and this row may leave it) only after closing.
  const [done, setDone] = useState<ReviewResult | null>(null);

  async function review(status: "approved" | "rejected") {
    if (status === "rejected" && !note.trim()) return setError("A note is required to reject");
    setBusy(true);
    setError("");
    try {
      const result = await reviewApplication(application.uuid, {
        status,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setDone(result);
    } catch (cause) {
      const { message, fields } = toApiError(cause);
      setError(fields.note ?? message);
    }
    setBusy(false);
  }

  function close() {
    setOpen(false);
    if (done) refresh();
    setDone(null);
  }

  const details: [string, string | null][] = [
    ["Applicant", application.applicantName],
    ["Phone", application.phone],
    ["Email", application.email],
    ["Registration", application.registrationNumber],
    ["Province", application.provinceName],
    ["Address", application.address],
    ["Heard of us", application.referralSource && t(application.referralSource.replace(/_/g, " "))],
    ["Submitted", application.submittedAt && new Date(application.submittedAt).toLocaleString(dateLocale(locale))],
    ["Reviewed by", application.reviewedBy],
    ["Note", application.reviewNote],
  ];

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {application.status === "pending" ? t("Review") : t("View")}
      </Button>
      {open && (
        <Modal title={application.businessName} onClose={close}>
          <dl className="grid grid-cols-[8rem_1fr] gap-1 text-sm">
            {details.map(
              ([label, value]) =>
                value && (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{t(label)}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
            )}
          </dl>
          {done ? (
            <div role="status" className="mt-4 rounded-lg border p-3 text-sm">
              <p className="font-medium">{done.status === "approved" ? t("Shop created.") : t("Application rejected.")}</p>
              {done.temporaryPassword && (
                <p className="mt-1">
                  {t("Give the owner this temporary password now; it is not shown again:")}{" "}
                  <code className="font-mono font-semibold select-all">{done.temporaryPassword}</code>
                </p>
              )}
              <p className="mt-1 text-muted-foreground">{t("SMS is not connected yet, so nothing was sent to the applicant.")}</p>
            </div>
          ) : (
            application.status === "pending" && (
              <div className="mt-4 grid gap-2">
                <label htmlFor="review-note" className="text-sm font-medium">
                  {t("Note (required to reject)")}
                </label>
                <textarea id="review-note" rows={3} className={`${controlClass} h-auto py-2`} value={note} onChange={(e) => setNote(e.target.value)} />
                <ErrorText>{t(error)}</ErrorText>
                <div className="flex gap-2">
                  <Button disabled={busy} onClick={() => review("approved")}>
                    {t("Approve")}
                  </Button>
                  <Button variant="destructive" disabled={busy} onClick={() => review("rejected")}>
                    {t("Reject")}
                  </Button>
                </div>
              </div>
            )
          )}
        </Modal>
      )}
    </>
  );
}

export function Applications() {
  return (
    <ResourcePage<Application>
      title="Shop applications"
      resource={applicationResource}
      searchLabel="Search business, name, phone"
      filters={[
        { name: "status", label: "Status", options: toOptions(["pending", "approved", "rejected"]), initial: "pending" },
        { name: "provinceUuid", label: "Province", optionsFrom: optionSources.provinces },
        { name: "referralSource", label: "Source", options: SOURCES },
      ]}
      columns={[
        { header: "Business", cell: (a) => a.businessName },
        { header: "Applicant", cell: (a) => a.applicantName },
        { header: "Phone", cell: (a) => a.phone },
        { header: "Province", cell: (a) => a.provinceName ?? "—" },
        { header: "Status", cell: (a) => <Badge value={a.status} /> },
      ]}
      create={{ label: "New application", initial: {} }}
      fields={[
        { name: "businessName", label: "Business name", required: true },
        { name: "applicantName", label: "Applicant name", required: true },
        { name: "phone", label: "Phone", required: true },
        { name: "email", label: "Email" },
        { name: "registrationNumber", label: "Registration number" },
        { name: "provinceUuid", label: "Province", type: "select", optionsFrom: optionSources.provinces },
        { name: "address", label: "Address", type: "textarea" },
        { name: "referralSource", label: "How they heard of us", type: "select", options: SOURCES },
      ]}
      rowAction={(application, refresh) => <Review application={application} refresh={refresh} />}
    />
  );
}
