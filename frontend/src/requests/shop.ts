import type { Shop } from "@/lib/types";
import { createResource } from "./resource";

export const shopResource = createResource<Shop>("admin/shops");
