import type { ServiceSettings } from '../model/ServiceSettings';
import type { ServiceStats } from '../model/ServiceStats';
import { PolledApi } from '../polling/PolledApi';

/**
 * A web service that provides data around mining, e.g. for calculating the profitability.
 */
export abstract class Service<S extends ServiceSettings> extends PolledApi<S, ServiceStats> {
    /**
     *
     */
    protected override getSubject(): string {
        return 'service';
    }

    /**
     *
     */
    protected override getLoggerName(): string {
        return `Service[${this.settings.id}, ${this.settings.serviceType}]`;
    }
}
