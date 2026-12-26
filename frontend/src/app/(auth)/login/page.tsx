import { Truck } from "lucide-react";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "./login-form";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Sign in");

export default async function LoginPage() {
  const t = await getT();
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-900 p-12 text-white lg:flex">
        <div aria-hidden className="absolute -top-24 -right-24 size-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 size-96 rounded-full bg-violet-500/30 blur-3xl" />
        <div className="relative flex items-center gap-3 text-lg font-semibold">
          <span className="grid size-10 place-items-center rounded-xl bg-white/10">
            <Truck aria-hidden className="size-5" />
          </span>
          {t("Logistics")}
        </div>
        <div className="relative">
          <p className="text-4xl leading-tight font-semibold tracking-tight">{t("Deliveries across Cambodia, in one place.")}</p>
          <p className="mt-4 text-indigo-200">{t("Shops, warehouses, routes and vehicles.")}</p>
        </div>
        <p className="relative text-sm text-indigo-300">{t("Admin and shop portal")}</p>
      </section>
      <div className="relative flex items-center justify-center p-6">
        <LanguageSwitch className="absolute top-4 right-4" />
        <Card className="w-full max-w-sm shadow-xl shadow-indigo-500/10 [--card-spacing:--spacing(6)]">
          <CardHeader>
            <CardTitle>
              <h1 className="text-xl font-semibold">{t("Sign in to Logistics")}</h1>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
