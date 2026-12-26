import { Users } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Users");

export default function Page() {
  return <Users />;
}
