'use strict';

const { assert } = require('chai');

const ResolveTask = require('../../../src/ResolveTask');
const addresses = require('../../addresses');

describe('Unit: ResolveTask::addResolveCallback', () => {
    let task;

    const hostname = addresses.INET_HOST1;
    const ipVersion = 4;

    beforeEach(() => {
        task = new ResolveTask(hostname, ipVersion);
    });

    it('must correct add callbacks to run when task has been resolved', () => {
        const resolvedCallback = () => {};
        const handle = { addTask: () => {} }; // Mock handle

        assert.strictEqual(task._callbacks.size, 0);

        task.addResolvedCallback(handle, resolvedCallback);

        assert.strictEqual(task._callbacks.size, 1);
        assert.strictEqual(task._callbacks.get(handle), resolvedCallback);
    });
});
