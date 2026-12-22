import { expect } from 'chai';
import { calculateProfitability, sumLoads } from '../profitability';
import type { CoinMarketData } from '../../model/ServiceStats';

const market: CoinMarketData = {
    coin: 'BTC',
    algorithm: 'SHA-256',
    price: 50_000,
    // 1 TH/s yields 0.05 USD per day
    coinsPerHash: 1e-18,
    revenuePerHash: 5e-14,
};

describe('profitability', () => {
    it('calculates revenue, cost, profit and break-even price per day', () => {
        const result = calculateProfitability({ hashrate: 100e12, power: 2500 }, market, {
            electricityPrice: 0.1,
            poolFee: 2,
        });
        expect(result.coins).to.be.closeTo(0.000098, 1e-12);
        expect(result.revenue).to.be.closeTo(4.9, 1e-9);
        expect(result.cost).to.be.closeTo(6, 1e-9); // 60 kWh
        expect(result.profit).to.be.closeTo(-1.1, 1e-9);
        expect(result.breakEvenPrice).to.be.closeTo(4.9 / 60, 1e-9);
    });

    it('leaves out what depends on an unknown value', () => {
        const costs = { electricityPrice: 0.1, poolFee: 0 };
        const withoutPower = calculateProfitability({ hashrate: 100e12 }, market, costs);
        expect(withoutPower.revenue).to.be.closeTo(5, 1e-9);
        expect(withoutPower).to.include({ cost: undefined, profit: undefined, breakEvenPrice: undefined });

        const withoutHashrate = calculateProfitability({ power: 1000 }, market, costs);
        expect(withoutHashrate.cost).to.be.closeTo(2.4, 1e-9);
        expect(withoutHashrate).to.include({ revenue: undefined, profit: undefined, breakEvenPrice: undefined });
    });

    it('has no break-even price without a load', () => {
        const result = calculateProfitability({ hashrate: 0, power: 0 }, market, { electricityPrice: 0.1, poolFee: 0 });
        expect(result).to.include({ revenue: 0, cost: 0, profit: 0, breakEvenPrice: undefined });
    });

    it('adds up loads, without hiding an unknown value', () => {
        expect(sumLoads([{ hashrate: 1, power: 10 }, { hashrate: 2 }])).to.deep.equal({
            hashrate: 3,
            power: undefined,
        });
        expect(sumLoads([{ hashrate: 1 }, { hashrate: 2, power: 10 }]).power).to.equal(undefined);
    });
});
