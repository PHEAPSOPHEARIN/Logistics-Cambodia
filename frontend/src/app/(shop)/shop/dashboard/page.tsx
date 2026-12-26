import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Dashboard");

export default async function DashboardPage() {
  const t = await getT();
  return (
    <>
      <h1 className="text-2xl font-semibold">{t("Dashboard")}</h1>
      <p className="mt-2 text-muted-foreground">{t("Figures will appear here once the orders API is available.")}</p>
    </>
  );
}
