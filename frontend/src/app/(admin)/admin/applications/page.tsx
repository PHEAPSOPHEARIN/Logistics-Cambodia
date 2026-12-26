import { Applications } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Applications");

export default function Page() {
  return <Applications />;
}
