export const shippingCoverage = { all: 'All districts', dhaka: 'Dhaka district', outside_dhaka: 'Outside Dhaka district' } as const;

export interface ShippingMethod {
  id: number;
  name: string;
  fee: number;
  active: boolean;
  coverage?: keyof typeof shippingCoverage;
}
