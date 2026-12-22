import { Service } from './Service';
import type { WhatToMineSettings } from '../model/ServiceSettings';
import type { ServiceStats } from '../model/ServiceStats';
import { parseNumber } from '../../utils/hashrate-utils';
import { RequestThrottle } from '../../utils/request-throttle';

export const WHAT_TO_MINE_DEFAULT_BASE_URL = 'https://whattomine.com';

/**
 * Prices and difficulties only change slowly, so there is nothing to gain from asking more often.
 */
export const WHAT_TO_MINE_MIN_POLL_INTERVAL_MS = 5 * 60_000;

export const WHAT_TO_MINE_DEFAULT_POLL_INTERVAL_MS = 10 * 60_000;

/**
 * How long a request may take before it counts as failed. The default is the poll interval, which is far too long here.
 */
const REQUEST_TIMEOUT_MS = 30_000;

/**
 * Shared by all WhatToMine devices, so several of them don't send their requests at once after the adapter start.
 */
export const whatToMineThrottle = new RequestThrottle(5_000);

/**
 * A coin of WhatToMine.
 */
export interface WhatToMineCoin {
    /** WhatToMine's id of the coin, see https://whattomine.com/calculators */
    id: number;
    /** ticker symbol, also used to verify the response */
    tag: string;
    /**
     *
     */
    name: string;
    /**
     *
     */
    algorithm: string;
    /** what the `hr` parameter is given in, in H/s: WhatToMine uses a different unit per algorithm */
    unit: number;
    /**
     * The hashrate to ask for, in {@link unit}, below 1 % of the coin's network. It has to be large enough that the
     * result, rounded to cents, is precise. But the larger it is compared to the network, the lower the yield per H/s
     * gets, because WhatToMine adds it to the network hashrate for most coins.
     */
    referenceHashrate: number;
}

/**
 * The coins that can be selected: the ones supported miners can mine.
 */
export const whatToMineCoins: readonly WhatToMineCoin[] = [
    { id: 1, tag: 'BTC', name: 'Bitcoin', algorithm: 'SHA-256', unit: 1e12, referenceHashrate: 1_000_000 },
    { id: 193, tag: 'BCH', name: 'Bitcoin Cash', algorithm: 'SHA-256', unit: 1e12, referenceHashrate: 10_000 },
    { id: 431, tag: 'FB', name: 'Fractal Bitcoin', algorithm: 'SHA-256', unit: 1e12, referenceHashrate: 500 },
    { id: 4, tag: 'LTC', name: 'Litecoin', algorithm: 'Scrypt', unit: 1e9, referenceHashrate: 10_000 },
    { id: 6, tag: 'DOGE', name: 'Dogecoin', algorithm: 'Scrypt', unit: 1e9, referenceHashrate: 10_000 },
    { id: 352, tag: 'KAS', name: 'Kaspa', algorithm: 'kHeavyHash', unit: 1e12, referenceHashrate: 1_000 },
    { id: 349, tag: 'ALPH', name: 'Alephium', algorithm: 'Blake3', unit: 1e9, referenceHashrate: 20_000 },
    { id: 101, tag: 'XMR', name: 'Monero', algorithm: 'RandomX', unit: 1e3, referenceHashrate: 30_000 },
    { id: 162, tag: 'ETC', name: 'Ethereum Classic', algorithm: 'Etchash', unit: 1e6, referenceHashrate: 1_000_000 },
    { id: 353, tag: 'ETHW', name: 'EthereumPoW', algorithm: 'Ethash', unit: 1e6, referenceHashrate: 10_000 },
    { id: 234, tag: 'RVN', name: 'Ravencoin', algorithm: 'KawPow', unit: 1e6, referenceHashrate: 3_000 },
    { id: 340, tag: 'ERG', name: 'Ergo', algorithm: 'Autolykos', unit: 1e6, referenceHashrate: 4_000 },
    { id: 166, tag: 'ZEC', name: 'Zcash', algorithm: 'Equihash', unit: 1e3, referenceHashrate: 200_000 },
];

/**
 * `GET /coins/<id>.json`
 */
export interface WhatToMineCoinResponse {
    /**
     *
     */
    tag?: string;
    /**
     *
     */
    algorithm?: string;
    /**
     *
     */
    difficulty?: number;
    /** network hashrate in H/s */
    nethash?: number;
    /** coins per day, e.g. "1,619.022155" */
    estimated_rewards?: string;
    /** USD per day, e.g. "$67,529.41" */
    revenue?: string;
    /** whether WhatToMine's data on the coin is out of date */
    lagging?: boolean;
}

/**
 * Market data of a coin from WhatToMine's coin calculator.
 *
 * Asks for the yield of a fixed reference hashrate without costs and scales it: results for the hashrate of a small
 * miner would lose their precision, being rounded to cents. One request is enough for any number of miners this way,
 * and hashrate, power and electricity price of the user aren't sent to WhatToMine.
 */
export class WhatToMine extends Service<WhatToMineSettings> {
    /**
     *
     */
    public override getMinPollInterval(): number {
        return WHAT_TO_MINE_MIN_POLL_INTERVAL_MS;
    }

    /**
     *
     */
    public override getWebUrl(): string {
        return `${WHAT_TO_MINE_DEFAULT_BASE_URL}/coins/${this.settings.coinId}`;
    }

    /**
     *
     */
    public override async fetchStats(): Promise<ServiceStats> {
        const coin = getWhatToMineCoin(this.settings.coinId);
        if (!coin) {
            throw new Error(`coin ${this.settings.coinId} is not supported`);
        }
        const query = `hr=${coin.referenceHashrate}&p=0&fee=0&cost=0`;
        return WhatToMine.toServiceStats(
            coin,
            await this.request<WhatToMineCoinResponse>(`coins/${coin.id}.json?${query}`),
        );
    }

    /**
     * Convert the API response for the coin's reference hashrate to the yield per H/s.
     *
     * @param coin - the coin that was asked for
     * @param response - the API response
     */
    public static toServiceStats(coin: WhatToMineCoin, response: WhatToMineCoinResponse): ServiceStats {
        const coins = parseAmount(response.estimated_rewards);
        const revenue = parseAmount(response.revenue);
        // the tag is checked because the hashrate unit and the algorithm depend on the coin
        if (response.tag !== coin.tag || coins === undefined || coins <= 0 || revenue === undefined) {
            throw new Error(`unexpected response for ${coin.tag}: ${JSON.stringify(response).slice(0, 200)}`);
        }
        const hashrate = coin.referenceHashrate * coin.unit;
        return {
            market: {
                coin: coin.tag,
                algorithm: coin.algorithm,
                price: revenue / coins,
                coinsPerHash: coins / hashrate,
                revenuePerHash: revenue / hashrate,
                difficulty: parseNumber(response.difficulty),
                networkHashrate: parseNumber(response.nethash),
                lagging: response.lagging,
            },
            raw: response,
        };
    }

    private request<T>(path: string): Promise<T> {
        const baseUrl = (this.settings.baseUrl || WHAT_TO_MINE_DEFAULT_BASE_URL).replace(/\/+$/, '');
        return whatToMineThrottle.run(
            baseUrl,
            async () => {
                this.logger.debug(`GET ${baseUrl}/${path}`);
                const response = await fetch(`${baseUrl}/${path}`, {
                    headers: { Accept: 'application/json' },
                    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
                });
                if (!response.ok) {
                    // the start of the body usually says why, e.g. bot protection answering instead of the API
                    const body = (await response.text().catch(() => '')).trim().slice(0, 200);
                    throw new Error(
                        `request ${path} failed: HTTP ${response.status} ${response.statusText}${body ? `: ${body}` : ''}`,
                    );
                }
                return (await response.json()) as T;
            },
            () => this.isClosed(),
        );
    }
}

/**
 * The supported coin with the given id, if any.
 *
 * @param id - WhatToMine's id of the coin
 */
export function getWhatToMineCoin(id: number): WhatToMineCoin | undefined {
    return whatToMineCoins.find(coin => coin.id === id);
}

/**
 * Parse an amount as WhatToMine formats it, e.g. `$67,529.41`, `-$5.10` or `0.000047`.
 *
 * @param value - the formatted amount
 */
function parseAmount(value: unknown): number | undefined {
    return parseNumber(typeof value === 'string' ? value.replace(/[$,]/g, '') : value);
}
