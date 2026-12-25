import { TransitType } from '@prisma/client';

export interface RouteEndpoint {
  id: number;
  zone: number;
}

export interface RouteRule {
  transitType: TransitType;
  slaDays: number;
}

/** Shared by the seeder and (later) the admin bulk-seed endpoint. */
export function resolveRouteRule(origin: RouteEndpoint, destination: RouteEndpoint): RouteRule {
  if (origin.id === destination.id) return { transitType: 'local', slaDays: 1 };
  if (origin.zone === destination.zone) return { transitType: 'direct', slaDays: 2 };
  return { transitType: 'via_hub', slaDays: 3 };
}
