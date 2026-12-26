import { Shops } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Shops");

export default function Page() {
  return <Shops />;
}
