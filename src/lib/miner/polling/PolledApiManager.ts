import { Logger } from '../model/Logger';
import type { PolledApi, PolledApiSettings } from './PolledApi';

/**
 * Keeps track of the initialized (polling) devices of one kind.
 */
export class PolledApiManager<
    S extends PolledApiSettings,
    D extends Pick<PolledApi<S, unknown>, 'settings' | 'init' | 'close'>,
> {
    private readonly devices: D[] = [];
    private readonly logger: Logger;

    /**
     * @param subject - what is managed, for log messages, e.g. `pool`
     * @param loggerName - name to use for the logger
     * @param create - creates the device for the given settings
     */
    constructor(
        private readonly subject: string,
        loggerName: string,
        private readonly create: (settings: S) => D,
    ) {
        this.logger = Logger.getLogger(loggerName);
    }

    /**
     * Create the device for the given settings and start polling it.
     *
     * @param settings - the device configuration
     */
    public async init(settings: S): Promise<D> {
        this.logger.info(`[init] initializing ${this.subject} with id ${settings.id}`);

        if (settings.id !== undefined && this.has(settings.id)) {
            throw new Error(`${this.subject} with id ${settings.id} is already initialized`);
        }

        const device = this.create(settings);
        // registered before anything is awaited, so a second init for the same id can't slip in
        this.devices.push(device);
        try {
            await device.init();
        } catch (e) {
            this.devices.splice(this.devices.indexOf(device), 1);
            await device.close();
            throw e;
        }
        return device;
    }

    /**
     * Stop polling the device with the given id.
     *
     * @param id - the device id
     */
    public async close(id: string): Promise<void> {
        this.logger.info(`[close] unloading ${this.subject} with id ${id}`);

        const device = this.get(id);
        if (!device) {
            this.logger.error(`[close] ${this.subject} with id ${id} not found`);
            return;
        }

        // unregistered first: the device no longer counts as active while its close is awaited
        this.devices.splice(this.devices.indexOf(device), 1);
        await device.close();
    }

    /**
     * Stop polling all devices.
     */
    public async closeAll(): Promise<void> {
        for (const device of this.devices.splice(0, this.devices.length)) {
            await device.close();
        }
    }

    /**
     * The initialized device with the given id, if any.
     *
     * @param id - the device id
     */
    public get(id: string): D | undefined {
        return this.devices.find(device => device.settings.id === id);
    }

    /**
     * Whether a device with the given id is initialized.
     *
     * @param id - the device id
     */
    public has(id: string): boolean {
        return this.get(id) !== undefined;
    }

    /**
     * All initialized devices (a copy).
     */
    public getAll(): D[] {
        return [...this.devices];
    }
}
