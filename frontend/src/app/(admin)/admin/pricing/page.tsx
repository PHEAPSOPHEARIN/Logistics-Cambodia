import { Pricing } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Pricing");

export default function Page() {
  return <Pricing />;
}
