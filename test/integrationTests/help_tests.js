const assert = require('node:assert/strict');

exports.runTests = function (suite) {
    suite('adapter help', getHarness => {
        it('advertises help and answers it alongside Device Manager messages', async () => {
            const harness = getHarness();
            await harness.changeAdapterConfig('miner', { native: { checkForUpdates: false } });
            const instance = await harness.getAdapterConfig();
            assert.equal(instance?.common.supportedMessages?.help, true);
            assert.equal(instance?.common.supportedMessages?.deviceManager, true);

            await harness.startAdapterAndWait();

            const reply = await new Promise(resolve => harness.sendTo('miner.0', 'help', {}, resolve));
            assert.deepEqual(reply.commands, [{ command: 'help', write: false }]);
            assert.match(reply.help, /miner\.0\.miner\.<minerId>/);
            assert.match(reply.help, /Automatic update checks are disabled for this instance/);
            assert.match(reply.help, /write with ack false/);

            const instanceInfo = await new Promise(resolve => harness.sendTo('miner.0', 'dm:instanceInfo', {}, resolve));
            assert.equal(instanceInfo.apiVersion, 'v3');
        }).timeout(30_000);
    });
};
