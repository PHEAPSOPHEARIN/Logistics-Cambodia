"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { controlClass, ErrorText, Table } from "@/components/data/controls";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { toApiError } from "@/lib/errors";
import type { Province } from "@/lib/types";

type Tier = { min: number; max: number | null; premium: number };
interface Settings {
  base_rate?: { amount: number };
  cbm_rate?: { amount: number };
  minimum_fee?: { amount: number };
  collection_fee_rate?: { amount: number };
  exchange_rate?: { rate: number };
  size_prices?: Record<string, number>;
  insurance_tiers?: Tier[];
  zone_pair_rates?: Record<string, number>;
  province_pair_rates?: Record<string, number>;
}

const num = (value: string) => (value.trim() === "" ? NaN : Number(value));

/** One setting group with its own Save button. */
function Section({ title, save, children }: { title: string; save: () => [key: string, value: unknown][]; children: React.ReactNode }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const client = useQueryClient();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    try {
      for (const [key, value] of save()) await api.put(`admin/pricing/${key}`, { value });
      setMessage({ ok: true, text: "Saved." });
      client.invalidateQueries({ queryKey: ["admin/pricing"] });
    } catch (error) {
      setMessage({ ok: false, text: toApiError(error).message });
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3" noValidate onChange={() => setMessage(null)}>
          {children}
          {message?.ok ? (
            <p role="status" className="text-sm text-green-700">
              {message.text}
            </p>
          ) : (
            <ErrorText>{message?.text}</ErrorText>
          )}
          <Button type="submit" className="justify-self-start">
            Save {title.toLowerCase()}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function NumberInput({ label, value, onChange, hideLabel }: { label: string; value: string; onChange: (v: string) => void; hideLabel?: boolean }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className={hideLabel ? "sr-only" : "font-medium"}>{label}</span>
      <Input type="number" step="any" min="0" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function General({ settings }: { settings: Settings }) {
  const SIZES = ["s", "m", "l", "xl"];
  const [v, setV] = useState<Record<string, string>>(() => ({
    base_rate: String(settings.base_rate?.amount ?? ""),
    cbm_rate: String(settings.cbm_rate?.amount ?? ""),
    minimum_fee: String(settings.minimum_fee?.amount ?? ""),
    collection_fee_rate: String(settings.collection_fee_rate?.amount ?? ""),
    exchange_rate: String(settings.exchange_rate?.rate ?? ""),
    ...Object.fromEntries(SIZES.map((s) => [s, String(settings.size_prices?.[s] ?? "")])),
  }));
  const field = (name: string, label: string) => (
    <NumberInput key={name} label={label} value={v[name]} onChange={(value) => setV((old) => ({ ...old, [name]: value }))} />
  );
  return (
    <Section
      title="Rates"
      save={() => [
        ["base_rate", { amount: num(v.base_rate) }],
        ["cbm_rate", { amount: num(v.cbm_rate) }],
        ["minimum_fee", { amount: num(v.minimum_fee) }],
        ["collection_fee_rate", { amount: num(v.collection_fee_rate) }],
        ["exchange_rate", { rate: num(v.exchange_rate) }],
        ["size_prices", Object.fromEntries(SIZES.map((s) => [s, num(v[s])]))],
      ]}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {field("base_rate", "Base rate (USD)")}
        {field("cbm_rate", "CBM rate")}
        {field("minimum_fee", "Minimum fee (USD)")}
        {field("collection_fee_rate", "Collection fee rate (0.02 = 2%)")}
        {field("exchange_rate", "Exchange rate (KHR per USD)")}
      </div>
      <div className="grid gap-3 sm:grid-cols-4">{SIZES.map((s) => field(s, `Size ${s.toUpperCase()} (USD)`))}</div>
    </Section>
  );
}

function Insurance({ initial }: { initial: Tier[] }) {
  const [tiers, setTiers] = useState(() => initial.map((t) => ({ min: String(t.min), max: t.max === null ? "" : String(t.max), premium: String(t.premium) })));
  const set = (i: number, key: "min" | "max" | "premium", value: string) =>
    setTiers((old) => old.map((t, j) => (i === j ? { ...t, [key]: value } : t)));
  return (
    <Section
      title="Insurance tiers"
      save={() => [["insurance_tiers", tiers.map((t) => ({ min: num(t.min), max: t.max === "" ? null : num(t.max), premium: num(t.premium) }))]]}
    >
      <Table headers={["From (USD)", "To (USD, empty = no limit)", "Premium (0.01 = 1%)", ""]}>
        {tiers.map((tier, i) => (
          <tr key={i}>
            {(["min", "max", "premium"] as const).map((key) => (
              <td key={key}>
                <NumberInput hideLabel label={`Tier ${i + 1} ${key}`} value={tier[key]} onChange={(value) => set(i, key, value)} />
              </td>
            ))}
            <td>
              <Button type="button" variant="outline" size="sm" onClick={() => setTiers((old) => old.filter((_, j) => i !== j))}>
                Remove
              </Button>
            </td>
          </tr>
        ))}
      </Table>
      <Button type="button" variant="outline" className="justify-self-start" onClick={() => setTiers((old) => [...old, { min: old.at(-1)?.max ?? "0", max: "", premium: "" }])}>
        Add tier
      </Button>
    </Section>
  );
}

function Zones({ initial }: { initial: Record<string, number> }) {
  const zones = [1, 2, 3, 4];
  const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])));
  return (
    <Section
      title="Zone rates"
      save={() => [["zone_pair_rates", Object.fromEntries(Object.entries(rates).filter(([, v]) => v !== "").map(([k, v]) => [k, num(v)]))]]}
    >
      <Table headers={["From \\ to", ...zones.map((z) => `Zone ${z}`)]}>
        {zones.map((from) => (
          <tr key={from}>
            <td className="font-medium">Zone {from}</td>
            {zones.map((to) => {
              const key = `zone_${from}_to_zone_${to}`;
              return (
                <td key={to}>
                  <NumberInput hideLabel label={`Zone ${from} to zone ${to}`} value={rates[key] ?? ""} onChange={(value) => setRates((old) => ({ ...old, [key]: value }))} />
                </td>
              );
            })}
          </tr>
        ))}
      </Table>
    </Section>
  );
}

function ProvincePairs({ initial, provinces }: { initial: Record<string, number>; provinces: Province[] }) {
  // Keys are "<origin>_to_<destination>" with slugs' dashes written as underscores.
  const key = (slug: string) => slug.replace(/-/g, "_");
  const nameOf = (part: string) => provinces.find((p) => key(p.slug) === part)?.name ?? part;
  const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const select = (label: string, value: string, onChange: (v: string) => void) => (
    <select aria-label={label} className={cn(controlClass, "w-auto")} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {provinces.map((p) => (
        <option key={p.uuid} value={key(p.slug)}>
          {p.name}
        </option>
      ))}
    </select>
  );
  return (
    <Section title="Province rates" save={() => [["province_pair_rates", Object.fromEntries(Object.entries(rates).map(([k, v]) => [k, num(v)]))]]}>
      <p className="text-sm text-muted-foreground">These override the zone rate for one origin and destination.</p>
      <Table headers={["Route", "Rate (USD)", ""]}>
        {Object.entries(rates).map(([pair, value]) => (
          <tr key={pair}>
            <td>{pair.split("_to_").map(nameOf).join(" → ")}</td>
            <td>
              <NumberInput hideLabel label={`Rate ${pair}`} value={value} onChange={(v) => setRates((old) => ({ ...old, [pair]: v }))} />
            </td>
            <td>
              <Button type="button" variant="outline" size="sm" onClick={() => setRates((old) => Object.fromEntries(Object.entries(old).filter(([k]) => k !== pair)))}>
                Remove
              </Button>
            </td>
          </tr>
        ))}
      </Table>
      <div className="flex flex-wrap gap-2">
        {select("Origin", from, setFrom)}
        {select("Destination", to, setTo)}
        <Button type="button" variant="outline" disabled={!from || !to} onClick={() => setRates((old) => ({ [`${from}_to_${to}`]: "", ...old }))}>
          Add route rate
        </Button>
      </div>
    </Section>
  );
}

export function Pricing() {
  const settings = useQuery({ queryKey: ["admin/pricing"], queryFn: async () => (await api.get<Settings>("admin/pricing")).data });
  const provinces = useQuery({ queryKey: ["provinces"], queryFn: async () => (await api.get<Province[]>("provinces")).data });
  const error = settings.error ?? provinces.error;
  return (
    <div className="grid max-w-4xl gap-4">
      <h1 className="text-2xl font-semibold">Pricing</h1>
      <ErrorText>{error && toApiError(error).message}</ErrorText>
      {settings.data && provinces.data ? (
        <>
          <General settings={settings.data} />
          <Insurance initial={settings.data.insurance_tiers ?? []} />
          <Zones initial={settings.data.zone_pair_rates ?? {}} />
          <ProvincePairs initial={settings.data.province_pair_rates ?? {}} provinces={provinces.data} />
        </>
      ) : (
        !error && <p className="text-muted-foreground">Loading…</p>
      )}
    </div>
  );
}
