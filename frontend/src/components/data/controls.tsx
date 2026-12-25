"use client";

import { useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const controlClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[90vh] w-[min(32rem,95vw)] rounded-xl border bg-background p-5 text-foreground backdrop:bg-black/40"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      {children}
    </dialog>
  );
}

export function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2">
        <thead className="bg-muted/40">
          <tr>
            {headers.map((header, i) => (
              <th key={i} className="font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Badge({ value }: { value: string }) {
  const tone =
    { active: "bg-green-100 text-green-800", approved: "bg-green-100 text-green-800", available: "bg-green-100 text-green-800", pending: "bg-amber-100 text-amber-800", maintenance: "bg-amber-100 text-amber-800", suspended: "bg-amber-100 text-amber-800", rejected: "bg-red-100 text-red-800", closed: "bg-red-100 text-red-800" }[value] ??
    "bg-muted text-muted-foreground";
  return <span className={cn("rounded-full px-2 py-0.5 text-xs whitespace-nowrap", tone)}>{value.replace(/_/g, " ")}</span>;
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  return children ? (
    <p role="alert" className="text-sm whitespace-pre-line text-destructive">
      {children}
    </p>
  ) : null;
}
