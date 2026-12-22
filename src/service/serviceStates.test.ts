import { expect } from 'chai';
import { getProfitabilityStateValues, getServiceStateObjects, getServiceStateValues } from './serviceStates';

describe('serviceStates', () => {
    const stats = {
        market: { coin: 'BTC', algorithm: 'SHA-256', price: 2, coinsPerHash: 1, revenuePerHash: 2 },
        raw: { a: 1 },
    };

    it('writes the reported values only, each to an existing state', () => {
        const values = getServiceStateValues(stats);
        expect(values).to.deep.equal({
            'info.coin': 'BTC',
            'info.algorithm': 'SHA-256',
            'market.price': 2,
            'raw.stats': '{"a":1}',
        });
        expect(Object.keys(getServiceStateObjects())).to.include.members(Object.keys(values));
    });

    it('writes null for a profitability value that is unknown', () => {
        expect(getProfitabilityStateValues({ hashrate: 1, revenue: 0 })).to.deep.equal({
            hashrate: 1,
            power: null,
            coins: null,
            revenue: 0,
            cost: null,
            profit: null,
            breakEvenPrice: null,
        });
    });
});
