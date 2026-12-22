export const serviceTypeKeys = ['whatToMine'] as const;

export type ServiceType = (typeof serviceTypeKeys)[number];

/**
 * Settings shared by all service types.
 */
export interface ServiceSettings {
    /**
     * Which service (and API) is used.
     */
    serviceType: ServiceType;
    /**
     * Id to uniquely identify this service.
     */
    id?: string;
    /**
     * Interval in milliseconds to poll the service's API for new data.
     */
    pollInterval: number;
}

/**
 * Profitability of mining a coin, calculated with the market data of WhatToMine (https://whattomine.com).
 */
export interface WhatToMineSettings extends ServiceSettings {
    /**
     *
     */
    serviceType: (typeof serviceTypeKeys)[0];
    /**
     * WhatToMine's id of the coin, one of `whatToMineCoins`.
     */
    coinId: number;
    /**
     * Price of electricity, in USD per kWh.
     */
    electricityPrice: number;
    /**
     * Fee of the pool, in percent of the revenue.
     */
    poolFee: number;
    /**
     * Ids of the miners the profitability is calculated for, using the hashrate and power they report. Without any,
     * it is calculated for {@link hashrate} and {@link power}.
     */
    minerIds: string[];
    /**
     * Hashrate to calculate with if no miners are selected, in H/s.
     */
    hashrate: number;
    /**
     * Power to calculate with if no miners are selected, in W. Also used for each selected miner that doesn't report
     * its power. 0 means not set.
     */
    power: number;
    /**
     * Base URL of the API. Defaults to https://whattomine.com.
     */
    baseUrl?: string;
}
