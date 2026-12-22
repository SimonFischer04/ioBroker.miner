import type { ServiceStats } from '../lib/miner/model/ServiceStats';
import type { Profitability } from '../lib/miner/service/profitability';

/*
    Object model of a service (relative to miner.<instance>.service.<serviceId>):
      enabled
      info.{serviceType, coin, algorithm, online, lastSeen}
      market.{price, difficulty, networkHashrate, lagging}
      profitability.{hashrate, power, coins, revenue, cost, profit, breakEvenPrice}
      miners.<minerId>.{hashrate, power, coins, revenue, cost, profit, breakEvenPrice}
      raw.stats
 */

type StateCommon = Partial<ioBroker.StateCommon> & Pick<ioBroker.StateCommon, 'name' | 'type'>;

export const serviceChannels: Record<string, string> = {
    info: 'service information',
    market: 'market data of the coin',
    profitability: 'profitability per day',
    miners: 'profitability per miner',
    raw: 'raw API data',
};

const readOnly = { read: true, write: false } as const;

const serviceStates: Record<
    string,
    { common: StateCommon; value?: (stats: ServiceStats) => ioBroker.StateValue | undefined }
> = {
    'info.serviceType': { common: { name: 'Service Type', type: 'string', role: 'text', ...readOnly } },
    'info.coin': {
        common: { name: 'Coin', type: 'string', role: 'text', ...readOnly },
        value: stats => stats.market.coin,
    },
    'info.algorithm': {
        common: { name: 'Algorithm', type: 'string', role: 'text', ...readOnly },
        value: stats => stats.market.algorithm,
    },
    'info.online': {
        common: { name: 'Online - service API reachable', type: 'boolean', role: 'indicator.reachable', ...readOnly },
    },
    'info.lastSeen': { common: { name: 'Last Seen', type: 'number', role: 'date', ...readOnly } },

    'market.price': {
        common: { name: 'Price of one coin', type: 'number', role: 'value', unit: 'USD', ...readOnly },
        value: stats => stats.market.price,
    },
    'market.difficulty': {
        common: { name: 'Network difficulty', type: 'number', role: 'value', ...readOnly },
        value: stats => stats.market.difficulty,
    },
    'market.networkHashrate': {
        common: { name: 'Network hashrate', type: 'number', role: 'value', unit: 'H/s', ...readOnly },
        value: stats => stats.market.networkHashrate,
    },
    'market.lagging': {
        common: { name: 'Data of the coin is out of date', type: 'boolean', role: 'indicator', ...readOnly },
        value: stats => stats.market.lagging,
    },

    'raw.stats': {
        common: { name: 'RAW Service Stats', type: 'string', role: 'json', expert: true, ...readOnly },
        value: stats => (stats.raw !== undefined ? JSON.stringify(stats.raw) : undefined),
    },
};

/**
 * The states with the profitability, in the channel `profitability` and in the channel of each miner.
 */
export const profitabilityStates: Record<keyof Profitability, StateCommon> = {
    hashrate: { name: 'Hashrate', type: 'number', role: 'value', unit: 'H/s', ...readOnly },
    power: { name: 'Power', type: 'number', role: 'value.power', unit: 'W', ...readOnly },
    coins: { name: 'Mined coins per day', type: 'number', role: 'value', ...readOnly },
    revenue: { name: 'Revenue per day', type: 'number', role: 'value', unit: 'USD', ...readOnly },
    cost: { name: 'Electricity cost per day', type: 'number', role: 'value', unit: 'USD', ...readOnly },
    profit: { name: 'Profit per day', type: 'number', role: 'value', unit: 'USD', ...readOnly },
    breakEvenPrice: {
        name: 'Electricity price up to which mining is profitable',
        type: 'number',
        role: 'value',
        unit: 'USD/kWh',
        ...readOnly,
    },
};

/**
 * The states (relative to the device object) to create for a service, without the ones per miner.
 */
export function getServiceStateObjects(): Record<string, StateCommon> {
    return {
        ...Object.fromEntries(Object.entries(serviceStates).map(([id, def]) => [id, def.common])),
        ...Object.fromEntries(
            Object.entries(profitabilityStates).map(([id, common]) => [`profitability.${id}`, common]),
        ),
    };
}

/**
 * The state values (relative to the device object) to write for new data of the service. Values it didn't report are
 * left out, so they keep their last value.
 *
 * @param stats - the new data
 */
export function getServiceStateValues(stats: ServiceStats): Record<string, ioBroker.StateValue> {
    const values: Record<string, ioBroker.StateValue> = {};
    for (const [id, def] of Object.entries(serviceStates)) {
        const value = def.value?.(stats);
        if (value !== undefined) {
            values[id] = value;
        }
    }
    return values;
}

/**
 * The state values (relative to the `profitability` or miner channel) of a profitability. Unknown values are null
 * rather than left out: the last value would be wrong, e.g. a profit from before the miner's power became unknown.
 *
 * @param profitability - the calculated profitability
 */
export function getProfitabilityStateValues(profitability: Profitability): Record<string, ioBroker.StateValue> {
    return Object.fromEntries(
        (Object.keys(profitabilityStates) as (keyof Profitability)[]).map(id => [id, profitability[id] ?? null]),
    );
}
