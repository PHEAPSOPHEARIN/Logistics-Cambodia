import { resolveRouteRule } from './route-rules';

describe('resolveRouteRule', () => {
  it('is local, 1 day, within one province', () => {
    expect(resolveRouteRule({ id: 1, zone: 2 }, { id: 1, zone: 2 })).toEqual({ transitType: 'local', slaDays: 1 });
  });
  it('is direct, 2 days, within one zone', () => {
    expect(resolveRouteRule({ id: 1, zone: 2 }, { id: 2, zone: 2 })).toEqual({ transitType: 'direct', slaDays: 2 });
  });
  it('goes via the hub, 3 days, across zones', () => {
    expect(resolveRouteRule({ id: 1, zone: 2 }, { id: 3, zone: 4 })).toEqual({ transitType: 'via_hub', slaDays: 3 });
  });
});
