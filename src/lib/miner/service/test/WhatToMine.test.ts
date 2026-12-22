import { expect } from 'chai';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { getWhatToMineCoin, WhatToMine, whatToMineCoins, type WhatToMineCoinResponse } from '../WhatToMine';
import { createService } from '../ServiceFactory';
import type { WhatToMineSettings } from '../../model/ServiceSettings';

// responses of https://whattomine.com/coins/<id>.json?hr=<referenceHashrate>&p=0&fee=0&cost=0, shortened
const btcSample: WhatToMineCoinResponse = {
    tag: 'BTC',
    algorithm: 'SHA-256',
    difficulty: 134676186573113.9,
    nethash: 814689882931716200000,
    estimated_rewards: '0.469066',
    revenue: '$21,044.33',
    lagging: false,
};
const dogeSample: WhatToMineCoinResponse = {
    tag: 'DOGE',
    algorithm: 'Scrypt',
    estimated_rewards: '58,054.826841',
    revenue: '$2,742.51',
};

function settings(override: Partial<WhatToMineSettings> = {}): WhatToMineSettings {
    return {
        serviceType: 'whatToMine',
        id: 'my-service',
        pollInterval: 600_000,
        coinId: 1,
        electricityPrice: 0.1,
        poolFee: 0,
        minerIds: [],
        hashrate: 0,
        power: 0,
        ...override,
    };
}

describe('WhatToMine', () => {
    it('converts the yield of the reference hashrate to the yield per H/s', () => {
        const { market, raw } = WhatToMine.toServiceStats(getWhatToMineCoin(1)!, btcSample);

        // 1 TH/s
        expect(market.revenuePerHash * 1e12).to.be.closeTo(0.02104433, 1e-10);
        expect(market.coinsPerHash * 1e12).to.be.closeTo(0.000000469066, 1e-15);
        expect(market.price).to.be.closeTo(44864, 1);
        expect(market).to.include({
            coin: 'BTC',
            algorithm: 'SHA-256',
            difficulty: 134676186573113.9,
            networkHashrate: 814689882931716200000,
            lagging: false,
        });
        expect(raw).to.equal(btcSample);
    });

    it('takes the hashrate unit of the coin into account', () => {
        const { market } = WhatToMine.toServiceStats(getWhatToMineCoin(6)!, dogeSample);

        // the reference is 10,000 GH/s
        expect(market.revenuePerHash * 1e9).to.be.closeTo(0.274251, 1e-9);
        expect(market.price).to.be.closeTo(0.04724, 1e-5);
    });

    for (const [name, response] of Object.entries<WhatToMineCoinResponse>({
        'of another coin': dogeSample,
        'without a revenue': { tag: 'BTC', estimated_rewards: '0.47' },
        'without mined coins': { tag: 'BTC', estimated_rewards: '0.0', revenue: '$0.00' },
    })) {
        it(`rejects a response ${name}`, () => {
            expect(() => WhatToMine.toServiceStats(getWhatToMineCoin(1)!, response)).to.throw('unexpected response');
        });
    }

    it('has every coin once', () => {
        expect(new Set(whatToMineCoins.map(coin => coin.id)).size).to.equal(whatToMineCoins.length);
    });

    describe('fetchStats', () => {
        let server: Server;
        let baseUrl: string;
        let status = 200;
        let body = '';
        const urls: string[] = [];

        before(async () => {
            server = createServer((req, res) => {
                urls.push(req.url ?? '');
                res.writeHead(status, { 'Content-Type': 'application/json' });
                res.end(body);
            });
            await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        });

        beforeEach(() => {
            urls.length = 0;
            // requests to the same base URL are spaced: use another one for each test
            baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/${Math.random()}`;
        });

        after(() => server.close());

        it('asks for the reference hashrate only, not for the values of the user', async () => {
            status = 200;
            body = JSON.stringify(btcSample);
            const service = createService(settings({ baseUrl, hashrate: 123, power: 456 }));

            const stats = await service.fetchStats();

            expect(stats.market.coin).to.equal('BTC');
            expect(urls).to.have.length(1);
            expect(urls[0].endsWith('/coins/1.json?hr=1000000&p=0&fee=0&cost=0')).to.equal(true);
        });

        it('reports why a request failed', async () => {
            status = 403;
            body = '{"errors":["Could not find active coin with id 1"]}';
            let error: unknown;
            try {
                await createService(settings({ baseUrl })).fetchStats();
            } catch (e) {
                error = e;
            }
            expect(String(error)).to.contain('HTTP 403').and.to.contain('Could not find active coin');
        });

        it('rejects a coin that is not supported', async () => {
            let error: unknown;
            try {
                await createService(settings({ baseUrl, coinId: 99999 })).fetchStats();
            } catch (e) {
                error = e;
            }
            expect(String(error)).to.contain('99999');
            expect(urls).to.have.length(0);
        });
    });

    it('raises a too short poll interval and links to the coin', () => {
        const service = createService(settings({ pollInterval: 1000, coinId: 352 }));
        expect(service.getEffectivePollInterval()).to.equal(300_000);
        expect(service.getWebUrl()).to.equal('https://whattomine.com/coins/352');
    });
});
