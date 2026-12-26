import { Routes } from "./view";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Routes");

export default function Page() {
  return <Routes />;
}
