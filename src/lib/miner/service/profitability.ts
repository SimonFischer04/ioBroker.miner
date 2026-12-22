import type { CoinMarketData } from '../model/ServiceStats';

/**
 * Hashrate and power of a miner (or several). A value that isn't known is undefined.
 */
export interface MiningLoad {
    /**
     * Hashrate in H/s.
     */
    hashrate?: number;
    /**
     * Power in W.
     */
    power?: number;
}

/**
 * What mining costs besides the hardware.
 */
export interface MiningCosts {
    /**
     * Price of electricity, in USD per kWh.
     */
    electricityPrice: number;
    /**
     * Pool fee in percent of the revenue.
     */
    poolFee: number;
}

/**
 * Profitability of a load, all amounts per day. Values that can't be calculated are undefined.
 */
export interface Profitability extends MiningLoad {
    /**
     * Mined coins, after the pool fee.
     */
    coins?: number;
    /**
     * Value of the mined coins in USD, after the pool fee.
     */
    revenue?: number;
    /**
     * Cost of the electricity in USD.
     */
    cost?: number;
    /**
     * Revenue minus cost, in USD.
     */
    profit?: number;
    /**
     * Electricity price in USD per kWh up to which mining is profitable. Undefined without a load.
     */
    breakEvenPrice?: number;
}

/**
 * Calculate what mining with the given load yields and costs per day.
 *
 * @param load - hashrate and power
 * @param market - what the coin currently yields
 * @param costs - electricity price and pool fee
 */
export function calculateProfitability(load: MiningLoad, market: CoinMarketData, costs: MiningCosts): Profitability {
    const { hashrate, power } = load;
    const kwhPerDay = power !== undefined ? (power * 24) / 1000 : undefined;
    const afterFee = 1 - costs.poolFee / 100;

    const coins = hashrate !== undefined ? hashrate * market.coinsPerHash * afterFee : undefined;
    const revenue = hashrate !== undefined ? hashrate * market.revenuePerHash * afterFee : undefined;
    const cost = kwhPerDay !== undefined ? kwhPerDay * costs.electricityPrice : undefined;
    return {
        hashrate,
        power,
        coins,
        revenue,
        cost,
        profit: revenue !== undefined && cost !== undefined ? revenue - cost : undefined,
        breakEvenPrice: revenue !== undefined && kwhPerDay ? revenue / kwhPerDay : undefined,
    };
}

/**
 * Add up loads. A sum is undefined if one of its values is: a total without a part of the miners would be misleading.
 *
 * @param loads - the loads to add up
 */
export function sumLoads(loads: readonly MiningLoad[]): MiningLoad {
    const sum = (values: (number | undefined)[]): number | undefined =>
        values.reduce<number | undefined>(
            (total, value) => (total === undefined || value === undefined ? undefined : total + value),
            0,
        );
    return { hashrate: sum(loads.map(load => load.hashrate)), power: sum(loads.map(load => load.power)) };
}
