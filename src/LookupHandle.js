'use strict';

/**
 * Handle returned by lookup() that allows cancellation of DNS queries
 */
class LookupHandle {
    constructor() {
        this._tasks = [];
        this._cancelled = false;
    }

    /**
     * Add a task to track
     * @param {ResolveTask} task
     */
    addTask(task) {
        if (!this._cancelled) {
            this._tasks.push(task);
        }
    }

    /**
     * Cancel all pending DNS resolution tasks for this handle
     */
    cancel() {
        if (this._cancelled) {
            return;
        }

        this._cancelled = true;

        this._tasks.forEach(task => {
            task.cancelHandle(this);
        });

        this._tasks = [];
    }

    /**
     * Check if this handle has been cancelled
     * @returns {boolean}
     */
    isCancelled() {
        return this._cancelled;
    }
}

module.exports = LookupHandle;

