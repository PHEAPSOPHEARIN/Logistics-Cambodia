import { Warehouses } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Warehouses");

export default function Page() {
  return <Warehouses />;
}
