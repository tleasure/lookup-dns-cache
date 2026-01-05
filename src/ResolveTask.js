'use strict';

/**
 * @typedef {Object} Address
 * @property {string} address - IPv4 or IPv6 address
 * @property {number} ttl - IP DNS TTL
 * @property {number} family - IP family
 * @property {number} expiredTime - DNS TTL expiration timestamp
 */

const assert = require('assert');
const dns = require('dns');
const { EventEmitter } = require('events');

const _ = require('lodash');

class ResolveTask extends EventEmitter {
    /**
     * @returns {number}
     */
    static get IPv4() {
        return 4;
    }

    /**
     * @returns {number}
     */
    static get IPv6() {
        return 6;
    }

    /**
     * @param {string} hostname
     * @param {number} ipVersion
     */
    constructor(hostname, ipVersion) {
        super();

        assert(
            _.isString(hostname) && hostname.length > 0,
            `hostname must be not empty string, '${hostname}' has been provided.`
        );

        assert(
            ipVersion === ResolveTask.IPv4 || ipVersion === ResolveTask.IPv6,
            `ipVersion must be 4 or 6. '${ipVersion}' has been provided.`
        );

        this._callbacks = new Map(); // Map<handle, callback>
        this._hostname = hostname;
        this._ipVersion = ipVersion;
        this._dnsResolver = new dns.Resolver();
        this._resolverMethod =
            ipVersion === ResolveTask.IPv4 ? 'resolve4' : 'resolve6';
        this._cancelled = false;
        this._isResolved = false;

        this._resolved = this._resolved.bind(this);
    }

    /**
     * @param {LookupHandle} handle
     * @param {Function} callback
     */
    addResolvedCallback(handle, callback) {
        this._callbacks.set(handle, callback);
    }

    run() {
        this._dnsResolver[this._resolverMethod](
            this._hostname,
            { ttl: true },
            this._resolved
        );
    }

    /**
     * Cancel a specific handle's callback
     * @param {LookupHandle} handle
     */
    cancelHandle(handle) {
        const callback = this._callbacks.get(handle);

        if (callback) {
            this._callbacks.delete(handle);

            // Notify the cancelled callback
            const error = new Error(`queryA ECANCELLED ${this._hostname}`);
            error.code = 'ECANCELLED';
            error.hostname = this._hostname;
            setImmediate(() => callback(error, null));

            // If all handles cancelled and not yet resolved, cancel the DNS resolver
            if (this._callbacks.size === 0 && !this._isResolved) {
                this._cancelled = true;
                this._dnsResolver.cancel();
            }
        }
    }

    /**
     * Cancel the DNS resolution (all handles)
     */
    cancel() {
        if (!this._cancelled && !this._isResolved) {
            this._cancelled = true;
            this._dnsResolver.cancel();
        }
    }

    /**
     * @param {Error} error
     * @param {Address[]} addresses
     * @emits ResolveTask#addresses array of addresses
     * @emits ResolveTask#done notification about completion
     * @private
     */
    _resolved(error, addresses) {
        this._isResolved = true;

        // Handle cancellation - only if ALL handles were cancelled
        if (error && error.code === 'ECANCELLED') {
            // Notify any remaining callbacks (shouldn't be any if properly cancelled)
            this._callbacks.forEach(callback => {
                setImmediate(() => callback(error, null));
            });
            this._callbacks.clear();
            this.emit('done');
            return;
        }

        // If all callbacks were individually cancelled, just cleanup
        if (this._callbacks.size === 0) {
            this.emit('done');
            return;
        }

        if (!error) {
            assert(Array.isArray(addresses), 'addresses must be an array.');

            addresses.forEach(address => {
                address.family = this._ipVersion;
                address.expiredTime = Date.now() + address.ttl * 1000;
            });

            this.emit('addresses', addresses);
        }

        // Call only the callbacks that haven't been cancelled
        this._callbacks.forEach(callback => {
            setImmediate(() => callback(error, addresses));
        });

        this._callbacks.clear();

        this.emit('done');
    }
}

module.exports = ResolveTask;
