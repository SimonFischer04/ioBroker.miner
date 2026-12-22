import type {
    AvalonMinerSettings,
    BOSMinerSettings,
    BOSSettings,
    ClaymoreMinerSettings,
    IceRiverOcMinerSettings,
    MinerSettings,
    TeamRedMinerSettings,
    XMRigSettings,
} from '../../lib/miner/model/MinerSettings';
import type { Category, categoryKeys } from '../../lib/miner/model/Category';
import type { BraiinsPoolSettings, PoolSettings } from '../../lib/miner/model/PoolSettings';
import type { ServiceSettings } from '../../lib/miner/model/ServiceSettings';
import { Logger } from '../../lib/miner/model/Logger';

const logger = Logger.getLogger('IOBrokerMinerSettings');

/*
    this adapter needs/stores more info per miner than is strictly required if just using the lib, so create su-types
 */

// settings / native part of iobroker 'device'- objects
/**
 *
 */
export interface IOBrokerDeviceSettings {
    /**
     *
     */
    category: Category;
}

/**
 *
 */
export interface IOBrokerMinerSettings extends IOBrokerDeviceSettings {
    /**
     *
     */
    category: (typeof categoryKeys)[0];
    /**
     *
     */
    name: string;
    /**
     *
     */
    mac: string; // used as object id

    // adapter allows to temporarily disable handling a device (no connection created to the device, controls do nothing, ...)
    // does not really make sense in a lib context, as then it is also possible to just not initialise the device
    /**
     *
     */
    enabled: boolean;

    /**
     *
     */
    settings: MinerSettings;
}

/**
 *
 */
export interface IOBrokerPoolSettings extends IOBrokerDeviceSettings {
    /**
     *
     */
    category: (typeof categoryKeys)[1];
    /**
     * name for the user to identify the pool account
     */
    name: string;
    /**
     * adapter allows to temporarily disable handling a pool account (not polled)
     */
    enabled: boolean;
    /**
     *
     */
    settings: PoolSettings;
}

/**
 *
 */
export interface IOBrokerServiceSettings extends IOBrokerDeviceSettings {
    /**
     *
     */
    category: (typeof categoryKeys)[2];
    /**
     * name for the user to identify the service
     */
    name: string;
    /**
     * adapter allows to temporarily disable a service (not polled)
     */
    enabled: boolean;
    /**
     *
     */
    settings: ServiceSettings;
}

/**
 * Settings of a device the adapter knows how to handle.
 */
export type IOBrokerKnownDeviceSettings = IOBrokerMinerSettings | IOBrokerPoolSettings | IOBrokerServiceSettings;

// TODO: check everywhere this is used
/**
 *
 * @param settings - the device settings to check
 */
export function isMiner(settings?: Partial<IOBrokerDeviceSettings>): settings is IOBrokerMinerSettings {
    return settings?.category === 'miner';
}

/**
 *
 * @param settings - the device settings to check
 */
export function isPool(settings?: Partial<IOBrokerDeviceSettings>): settings is IOBrokerPoolSettings {
    return settings?.category === 'pool';
}

/**
 *
 * @param settings - the device settings to check
 */
export function isService(settings?: Partial<IOBrokerDeviceSettings>): settings is IOBrokerServiceSettings {
    return settings?.category === 'service';
}

/**
 * Whether the adapter knows how to handle devices of this category.
 *
 * @param settings - the device settings to check
 */
export function isKnownDevice(settings?: Partial<IOBrokerDeviceSettings>): settings is IOBrokerKnownDeviceSettings {
    return isMiner(settings) || isPool(settings) || isService(settings);
}

/**
 * Encrypt or decrypt the secrets of a pool account's settings.
 *
 * @param settings - the pool account settings, changed in place
 * @param transform - encrypts or decrypts a value
 */
function transformPoolSecrets(settings: IOBrokerPoolSettings, transform: (value: string) => string): void {
    switch (settings.settings.poolType) {
        case 'braiinsPool': {
            const braiinsSettings = settings.settings as BraiinsPoolSettings;
            if (braiinsSettings.apiToken) {
                braiinsSettings.apiToken = transform(braiinsSettings.apiToken);
            }
            break;
        }

        default: {
            break;
        }
    }
}

/**
 * Encrypt sensitive data in the settings
 *
 * @param settings - the settings to encrypt
 * @param encryptFunction - the function to encrypt a value
 */
export function encryptDeviceSettings(
    settings: IOBrokerDeviceSettings,
    encryptFunction: (value: string) => string,
): IOBrokerDeviceSettings {
    if (isPool(settings)) {
        transformPoolSecrets(settings, encryptFunction);
        return settings;
    }
    if (isService(settings)) {
        // no service has secrets yet
        return settings;
    }
    if (!isMiner(settings)) {
        logger.error(`category ${settings.category} is not yet supported.`);
        return settings;
    }

    // TODO: cleaner way to do this?
    switch (settings.settings.minerType) {
        case 'teamRedMiner': {
            const trmSettings = settings.settings as TeamRedMinerSettings;
            trmSettings.claymore.password = encryptFunction(trmSettings.claymore.password);
            break;
        }

        case 'claymoreMiner': {
            const claymoreSettings = settings.settings as ClaymoreMinerSettings;
            claymoreSettings.password = encryptFunction(claymoreSettings.password);
            break;
        }

        case 'xmRig': {
            const xmRigSettings = settings.settings as XMRigSettings;
            xmRigSettings.password = encryptFunction(xmRigSettings.password);
            break;
        }

        case 'iceRiverOcMiner': {
            const iceRiverOcSettings = settings.settings as IceRiverOcMinerSettings;
            iceRiverOcSettings.password = encryptFunction(iceRiverOcSettings.password);
            break;
        }

        case 'bos': {
            const bosSettings = settings.settings as BOSSettings;
            if (bosSettings.password) {
                bosSettings.password = encryptFunction(bosSettings.password);
            }
            break;
        }

        case 'bosMiner': {
            const bosMinerSettings = settings.settings as BOSMinerSettings;
            if (bosMinerSettings.password) {
                bosMinerSettings.password = encryptFunction(bosMinerSettings.password);
            }
            break;
        }

        case 'avalonMiner': {
            const avalonSettings = settings.settings as AvalonMinerSettings;
            if (avalonSettings.webPassword) {
                avalonSettings.webPassword = encryptFunction(avalonSettings.webPassword);
            }
            break;
        }

        default: {
            break;
        }
    }

    return settings;
}

/**
 * Decrypt sensitive data in the settings
 *
 * @param settings - the settings to decrypt
 * @param decryptFunction - the function to decrypt a value
 */
export function decryptDeviceSettings(
    settings: IOBrokerDeviceSettings,
    decryptFunction: (value: string) => string,
): IOBrokerDeviceSettings {
    if (isPool(settings)) {
        transformPoolSecrets(settings, decryptFunction);
        return settings;
    }
    if (isService(settings)) {
        // no service has secrets yet
        return settings;
    }
    if (!isMiner(settings)) {
        logger.error(`category ${settings.category} is not yet supported.`);
        return settings;
    }

    // TODO: cleaner way to do this?
    // maybe let miner define 'encryptedKeys'? .> na so inheritance ned ...
    // decrypt method in miner class!
    switch (settings.settings.minerType) {
        case 'teamRedMiner': {
            const trmSettings = settings.settings as TeamRedMinerSettings;
            trmSettings.claymore.password = decryptFunction(trmSettings.claymore.password);
            break;
        }

        case 'claymoreMiner': {
            const claymoreSettings = settings.settings as ClaymoreMinerSettings;
            claymoreSettings.password = decryptFunction(claymoreSettings.password);
            break;
        }

        case 'xmRig': {
            const xmRigSettings = settings.settings as XMRigSettings;
            xmRigSettings.password = decryptFunction(xmRigSettings.password);
            break;
        }

        case 'iceRiverOcMiner': {
            const iceRiverOcSettings = settings.settings as IceRiverOcMinerSettings;
            iceRiverOcSettings.password = decryptFunction(iceRiverOcSettings.password);
            break;
        }

        case 'bos': {
            const bosSettings = settings.settings as BOSSettings;
            if (bosSettings.password) {
                bosSettings.password = decryptFunction(bosSettings.password);
            }
            break;
        }

        case 'bosMiner': {
            const bosMinerSettings = settings.settings as BOSMinerSettings;
            if (bosMinerSettings.password) {
                bosMinerSettings.password = decryptFunction(bosMinerSettings.password);
            }
            break;
        }

        case 'avalonMiner': {
            const avalonSettings = settings.settings as AvalonMinerSettings;
            if (avalonSettings.webPassword) {
                avalonSettings.webPassword = decryptFunction(avalonSettings.webPassword);
            }
            break;
        }

        default: {
            break;
        }
    }

    return settings;
}
