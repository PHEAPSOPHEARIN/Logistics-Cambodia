import { Settings } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Settings");

export default function Page() {
  return <Settings />;
}
