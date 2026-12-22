export const categoryKeys = ['miner', 'pool', 'service'] as const;

export type Category = (typeof categoryKeys)[number];
