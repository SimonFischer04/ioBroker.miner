/**
 * Builds the read-only reply to the ioBroker help message.
 *
 * @param namespace - the full instance name, e.g. miner.0
 * @param automaticUpdateChecks - whether the instance checks for updates automatically
 * @returns the help text and the commands available to agents
 */
export function getAdapterHelp(
    namespace: string,
    automaticUpdateChecks: boolean,
): {
    help: string;
    commands: { command: string; write: boolean }[];
} {
    return {
        commands: [{ command: 'help', write: false }],
        help: `ioBroker.miner monitors and controls configured cryptocurrency miners.

Commands (sendTo ${namespace})
- help takes no parameters. Use {} as the payload. It returns { help, commands: [{ command, write }] }.
- The dm:* messages are the ioBroker Admin Device Manager protocol. Use ioBroker states to monitor and control miners.

States
- ${namespace}.info.connection lists reachable miners by name, comma-separated. An empty string means none are reachable.
- List device objects under ${namespace}.miner to find their IDs and common.name. The paths below are relative to
  ${namespace}.miner.<minerId>. State availability and populated values depend on the miner type and firmware.
- info.minerType identifies the configured driver. info.host is the configured address. info.online indicates that the
  adapter can reach the device. info.lastSeen is the time of the last successful poll in Unix milliseconds.
- info.version and info.firmwareVersion report the software/API and hardware firmware versions where available.
  info.latestVersion and info.updateAvailable report the latest known version and whether an update is available.
  An empty update result means unknown. Automatic update checks are ${automaticUpdateChecks ? 'enabled' : 'disabled'} for this instance.
  Check the state timestamps for the age of the results. The Admin Device Manager can check manually.
  info.autoUpgrade shows whether the miner upgrades automatically. info.autoUpgradeNextRun is in Unix milliseconds.
  info.rssi reports Wi-Fi signal strength in dBm on supported Avalon miners.
- stats.totalHashrate is in hashes per second, stats.power and stats.dynamicPowerTarget are in watts, and
  stats.efficiency is hashrate divided by power. stats.acceptedShares and stats.rejectedShares are counts.
- raw.stats holds the JSON-serialized API response for diagnostics. Braiins OS can report read-only hashboard
  telemetry in custom.hashboard<id>.* after polling the hardware. Check the object metadata for units.
- Avalon custom.filter.runtime reports hours since cleaning. custom.filter.cleanDue indicates that the configured
  interval was reached and stays false if the reminder is turned off.

Writable states (write with ack false)
- enabled (boolean) enables or disables management and polling for the device. Use control.running to start or stop mining.
- control.running (boolean) starts or resumes mining with true and stops or pauses it with false on supported miners.
- control.profile (string) selects the Avalon work mode (low, medium, high). Use a value from common.states.
- control.powerTarget (number) sets the Braiins OS power target in watts. Use a positive value within common.min and
  common.max when provided. Changing it on legacy bosMiner restarts the mining process.
- Avalon custom.light.on and custom.lcd.on take booleans. custom.light.effect uses the numeric values in common.states
  and turns the light on. custom.light.brightness is 0–100%, custom.light.colorTemperature is 0–100, and
  custom.light.color takes #RRGGBB. Set custom.filter.reset to true after the filter has been cleaned.

How to act
- Ask which miner the user means if several devices match. Use the device's enabled, info.online and info.lastSeen
  states to distinguish disabled or unreachable devices from fresh telemetry.
- Change a state only when the user requests that action. Check that the control exists, common.write is true, and
  the miner is enabled and reachable before sending hardware controls. Follow the state's type and allowed values.
- After a hardware control, check fresh telemetry where available before reporting the physical outcome. An
  acknowledgment alone may only reflect that the adapter handled the write.
`,
    };
}
