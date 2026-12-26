import type { AccountUser } from "@/lib/types";
import { createResource } from "./resource";

export const userResource = createResource<AccountUser>("admin/users");
