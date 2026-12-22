import type { PoolSettings } from '../model/PoolSettings';
import type { PoolStats } from '../model/PoolStats';
import type { PoolFeatureKey } from '../model/PoolFeature';
import { PolledApi } from '../polling/PolledApi';

/**
 * A mining pool account whose statistics are polled from the pool's API.
 */
export abstract class Pool<S extends PoolSettings> extends PolledApi<S, PoolStats> {
    /**
     * The features this pool reports.
     */
    public abstract getSupportedFeatures(): PoolFeatureKey[];

    /**
     *
     */
    protected override getSubject(): string {
        return 'pool';
    }

    /**
     *
     */
    protected override getLoggerName(): string {
        return `Pool[${this.settings.id}, ${this.settings.poolType}]`;
    }
}
