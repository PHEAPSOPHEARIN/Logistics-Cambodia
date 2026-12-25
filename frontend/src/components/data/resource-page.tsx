"use client";

import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCanWrite } from "@/components/permissions-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { toApiError } from "@/lib/errors";
import type { Page } from "@/lib/types";
import { controlClass, ErrorText, Table } from "./controls";
import { type Field, FormModal, type Option, useOptions } from "./form-modal";

export interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
}

export interface Filter {
  name: string;
  label: string;
  options?: Option[];
  optionsFrom?: string;
  initial?: string;
}

interface Props<T> {
  title: string;
  /** API path of the list and of writes, e.g. "admin/shops" */
  path: string;
  /** Only when reading uses another path than writing */
  listPath?: string;
  columns: Column<T>[];
  fields?: Field[];
  filters?: Filter[];
  searchLabel?: string;
  create?: { label: string; initial: object };
  canEdit?: boolean;
  /** Reshapes a row into the edit form's values */
  toEditable?: (row: T) => object;
  canDelete?: (row: T) => boolean;
  rowAction?: (row: T, refresh: () => void) => React.ReactNode;
}

function FilterSelect({ filter, value, onChange }: { filter: Filter; value: string; onChange: (v: string) => void }) {
  const loaded = useOptions(filter.optionsFrom);
  return (
    <select aria-label={filter.label} className={cn(controlClass, "w-auto")} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{filter.label}: all</option>
      {(filter.options ?? loaded.data ?? []).map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function ResourcePage<T extends { uuid: string }>(props: Props<T>) {
  const { title, path, listPath = path, columns, fields, filters = [], searchLabel, rowAction, toEditable } = props;
  const canWrite = useCanWrite(path);
  const create = canWrite ? props.create : undefined;
  const canEdit = canWrite && props.canEdit;
  const canDelete = canWrite ? props.canDelete : undefined;
  const client = useQueryClient();
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.filter((f) => f.initial).map((f) => [f.name, f.initial!])),
  );
  const [editing, setEditing] = useState<T | "new" | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const params = Object.fromEntries(Object.entries({ ...selected, search }).filter(([, v]) => v));
  const list = useInfiniteQuery({
    queryKey: [listPath, params],
    initialPageParam: "",
    queryFn: async ({ pageParam }): Promise<Page<T>> => {
      const { data } = await api.get(listPath, { params: { ...params, ...(pageParam ? { cursor: pageParam } : {}) } });
      return Array.isArray(data) ? { data, nextCursor: null } : data;
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = list.data?.pages.flatMap((p) => p.data) ?? [];
  const refresh = () => {
    client.invalidateQueries({ queryKey: [listPath] });
    client.invalidateQueries({ queryKey: ["options"] });
  };

  async function save(body: Record<string, unknown>) {
    if (editing === "new") await api.post(path, body);
    else await api.put(`${path}/${editing!.uuid}`, body);
    refresh();
  }

  async function remove(row: T) {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    setActionError("");
    try {
      await api.delete(`${path}/${row.uuid}`);
      refresh();
    } catch (error) {
      setActionError(toApiError(error).message);
    }
  }

  const hasActions = canEdit || canDelete || rowAction;

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-semibold">{title}</h1>
        {searchLabel && (
          <Input aria-label={searchLabel} placeholder={searchLabel} className="w-56" value={typed} onChange={(e) => setTyped(e.target.value)} />
        )}
        {filters.map((filter) => (
          <FilterSelect
            key={filter.name}
            filter={filter}
            value={selected[filter.name] ?? ""}
            onChange={(v) => setSelected((old) => ({ ...old, [filter.name]: v }))}
          />
        ))}
        {create && <Button onClick={() => setEditing("new")}>{create.label}</Button>}
      </div>
      <ErrorText>{actionError || (list.error && toApiError(list.error).message)}</ErrorText>
      <Table headers={[...columns.map((c) => c.header), ...(hasActions ? [""] : [])]}>
        {rows.map((row) => (
          <tr key={row.uuid}>
            {columns.map((c) => (
              <td key={c.header}>{c.cell(row)}</td>
            ))}
            {hasActions && (
              <td>
                <div className="flex justify-end gap-2">
                  {rowAction?.(row, refresh)}
                  {canEdit && (
                    <Button variant="outline" size="sm" onClick={() => setEditing(row)}>
                      Edit
                    </Button>
                  )}
                  {canDelete?.(row) && (
                    <Button variant="destructive" size="sm" onClick={() => remove(row)}>
                      Delete
                    </Button>
                  )}
                </div>
              </td>
            )}
          </tr>
        ))}
        {!rows.length && (
          <tr>
            <td colSpan={columns.length + 1} className="text-muted-foreground">
              {list.isPending ? "Loading…" : "Nothing to show."}
            </td>
          </tr>
        )}
      </Table>
      {list.hasNextPage && (
        <Button variant="outline" className="justify-self-center" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
          Load more
        </Button>
      )}
      {editing && fields && (
        <FormModal
          title={editing === "new" ? create!.label : "Edit"}
          fields={fields}
          initial={editing === "new" ? create!.initial : (toEditable?.(editing) ?? editing)}
          editing={editing !== "new"}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
