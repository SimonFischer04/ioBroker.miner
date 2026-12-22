import type { Service } from './Service';
import type { ServiceSettings } from '../model/ServiceSettings';
import { createService } from './ServiceFactory';
import { PolledApiManager } from '../polling/PolledApiManager';

/**
 * Keeps track of the initialized (polling) services.
 */
export class ServiceManager extends PolledApiManager<ServiceSettings, Service<ServiceSettings>> {
    /**
     *
     */
    constructor() {
        super('service', 'ServiceManager', createService);
    }
}
