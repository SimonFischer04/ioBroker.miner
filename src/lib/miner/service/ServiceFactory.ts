import type { ServiceSettings, WhatToMineSettings } from '../model/ServiceSettings';
import type { Service } from './Service';
import { WhatToMine } from './WhatToMine';

/**
 * Create the service implementation for the given settings.
 *
 * @param settings - the service configuration
 */
export function createService(settings: ServiceSettings): Service<ServiceSettings> {
    switch (settings.serviceType) {
        case 'whatToMine': {
            return new WhatToMine(settings as WhatToMineSettings);
        }

        default: {
            throw new Error(`createService serviceType: ${String(settings.serviceType)} not supported yet`);
        }
    }
}
