import { PermissionsView } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Permissions");

export default function Page() {
  return <PermissionsView />;
}
