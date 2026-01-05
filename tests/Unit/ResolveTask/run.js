'use strict';

const { assert } = require('chai');
const sinon = require('sinon');

const ResolveTask = require('../../../src/ResolveTask');
const addresses = require('../../addresses');

describe('Unit: ResolveTask::run', () => {
    const hostname = addresses.INET_HOST1;
    const ipVersion = 4;

    it('must run resolver with correct set of params', () => {
        const task = new ResolveTask(hostname, ipVersion);

        const resolverSpy = sinon.spy(task._dnsResolver, task._resolverMethod);

        task.run();

        assert.isTrue(resolverSpy.calledOnce);
        assert.isTrue(
            resolverSpy.calledWithExactly(
                hostname,
                { ttl: true },
                task._resolved
            )
        );
    });
});
