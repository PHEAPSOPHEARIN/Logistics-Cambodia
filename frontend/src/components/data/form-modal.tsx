"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useT } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type ApiError, toApiError } from "@/lib/errors";
import { type FieldSpec, type FieldValue, toFormValues, toRequestBody } from "@/lib/form";
import { getOptions, type Option } from "@/requests/option";
import { controlClass, ErrorText, Modal } from "./controls";

export interface Field extends FieldSpec {
  label: string;
  options?: Option[];
  /** One of optionSources */
  optionsFrom?: string;
}

export const toOptions = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v.replace(/_/g, " ") }));

export function useOptions(path?: string) {
  return useQuery({
    queryKey: ["options", path],
    enabled: !!path,
    queryFn: () => getOptions(path!),
  });
}

function Control({ field, value, onChange }: { field: Field; value: FieldValue; onChange: (v: FieldValue) => void }) {
  const t = useT();
  const loaded = useOptions(field.optionsFrom);
  // Only fixed choices are translated; loaded ones are names from the database.
  const options = field.options?.map((o) => ({ ...o, label: t(o.label) })) ?? loaded.data ?? [];
  const id = `field-${field.name}`;
  if (field.type === "checkbox") {
    return <input id={id} type="checkbox" checked={value as boolean} onChange={(e) => onChange(e.target.checked)} />;
  }
  if (field.type === "textarea") {
    return (
      <textarea id={id} rows={3} className={`${controlClass} h-auto py-2`} value={value as string} onChange={(e) => onChange(e.target.value)} />
    );
  }
  if (field.type === "select") {
    return (
      <select id={id} className={controlClass} value={value as string} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  if (field.type === "multiselect") {
    const selected = value as string[];
    return (
      <div id={id} className="flex flex-wrap gap-3">
        {options.map((o) => (
          <label key={o.value} className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(o.value)}
              onChange={(e) => onChange(e.target.checked ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
            />
            {o.label}
          </label>
        ))}
      </div>
    );
  }
  return (
    <Input id={id} type={field.type ?? "text"} step="any" value={value as string} onChange={(e) => onChange(e.target.value)} />
  );
}

export function FormModal({
  title,
  fields,
  initial,
  editing,
  onSubmit,
  onClose,
}: {
  title: string;
  fields: Field[];
  initial: object;
  editing: boolean;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onClose: () => void;
}) {
  const t = useT();
  const [values, setValues] = useState(() => toFormValues(fields, initial));
  const [error, setError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(toRequestBody(fields, values, editing));
      onClose();
    } catch (cause) {
      setError(toApiError(cause));
      setSaving(false);
    }
  }

  const unmatched = Object.entries(error?.fields ?? {}).filter(([name]) => !fields.some((f) => f.name === name));

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3" noValidate>
        {fields.map((field) => (
          <div key={field.name} className="grid gap-1">
            <label htmlFor={`field-${field.name}`} className="text-sm font-medium">
              {t(field.label)}
              {field.required && " *"}
            </label>
            <Control field={field} value={values[field.name]} onChange={(v) => setValues((old) => ({ ...old, [field.name]: v }))} />
            <ErrorText>{error?.fields[field.name] && t(error.fields[field.name])}</ErrorText>
          </div>
        ))}
        <ErrorText>
          {error && [t(error.message), ...unmatched.map(([name, message]) => `${name}: ${message}`)].join("\n")}
        </ErrorText>
        <Button type="submit" disabled={saving}>
          {saving ? t("Saving…") : t("Save")}
        </Button>
      </form>
    </Modal>
  );
}
