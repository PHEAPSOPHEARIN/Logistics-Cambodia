"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";
import { type ApiError, toApiError } from "@/lib/errors";
import { type FieldSpec, type FieldValue, toFormValues, toRequestBody } from "@/lib/form";
import { controlClass, ErrorText, Modal } from "./controls";

export interface Option {
  value: string;
  label: string;
}

export interface Field extends FieldSpec {
  label: string;
  options?: Option[];
  /** Loads options from an API list (a plain array or a page of up to 100). */
  optionsFrom?: string;
}

export const toOptions = (values: string[]): Option[] => values.map((v) => ({ value: v, label: v.replace(/_/g, " ") }));

export function useOptions(path?: string) {
  return useQuery({
    queryKey: ["options", path],
    enabled: !!path,
    queryFn: async (): Promise<Option[]> => {
      const { data } = await api.get(path!);
      return (Array.isArray(data) ? data : data.data).map((row: { uuid: string; name: string }) => ({
        value: row.uuid,
        label: row.name,
      }));
    },
  });
}

function Control({ field, value, onChange }: { field: Field; value: FieldValue; onChange: (v: FieldValue) => void }) {
  const loaded = useOptions(field.optionsFrom);
  const options = field.options ?? loaded.data ?? [];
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
              {field.label}
              {field.required && " *"}
            </label>
            <Control field={field} value={values[field.name]} onChange={(v) => setValues((old) => ({ ...old, [field.name]: v }))} />
            <ErrorText>{error?.fields[field.name]}</ErrorText>
          </div>
        ))}
        <ErrorText>
          {error && [error.message, ...unmatched.map(([name, message]) => `${name}: ${message}`)].join("\n")}
        </ErrorText>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </form>
    </Modal>
  );
}
