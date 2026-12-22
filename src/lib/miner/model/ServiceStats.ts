/**
 * What mining a coin currently yields, independent of the hardware.
 */
export interface CoinMarketData {
    /**
     * Ticker symbol, e.g. `BTC`.
     */
    coin: string;
    /**
     * Mining algorithm, e.g. `SHA-256`.
     */
    algorithm: string;
    /**
     * Price of one coin, in USD.
     */
    price: number;
    /**
     * Coins mined per day with 1 H/s, before fees.
     */
    coinsPerHash: number;
    /**
     * Revenue per day with 1 H/s, in USD, before fees.
     */
    revenuePerHash: number;
    /**
     * Current network difficulty.
     */
    difficulty?: number;
    /**
     * Hashrate of the whole network, in H/s.
     */
    networkHashrate?: number;
    /**
     * Whether the source reports its own data on the coin as out of date.
     */
    lagging?: boolean;
}

/**
 * Data of a service.
 */
export interface ServiceStats {
    /**
     *
     */
    market: CoinMarketData;
    /**
     * Raw API response payload.
     */
    raw?: object;
}
