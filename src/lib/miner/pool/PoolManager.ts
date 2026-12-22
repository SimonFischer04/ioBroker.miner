import type { Pool } from './Pool';
import type { PoolSettings } from '../model/PoolSettings';
import { createPool } from './PoolFactory';
import { PolledApiManager } from '../polling/PolledApiManager';

/**
 * Keeps track of the initialized (polling) pool accounts.
 */
export class PoolManager extends PolledApiManager<PoolSettings, Pool<PoolSettings>> {
    /**
     *
     */
    constructor() {
        super('pool', 'PoolManager', createPool);
    }

    /**
     * The initialized pool with the given id, if any.
     *
     * @param id - the pool id
     */
    public getPool(id: string): Pool<PoolSettings> | undefined {
        return this.get(id);
    }

    /**
     * Whether a pool with the given id is initialized.
     *
     * @param id - the pool id
     */
    public hasPool(id: string): boolean {
        return this.has(id);
    }

    /**
     * All initialized pools (a copy).
     */
    public getPools(): Pool<PoolSettings>[] {
        return this.getAll();
    }
}
