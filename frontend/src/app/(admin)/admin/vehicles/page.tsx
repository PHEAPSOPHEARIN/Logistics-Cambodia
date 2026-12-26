import { Vehicles } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Vehicles");

export default function Page() {
  return <Vehicles />;
}
