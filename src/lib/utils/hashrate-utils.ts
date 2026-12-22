const HASHRATE_UNIT_FACTORS: Record<string, number> = {
    '': 1,
    k: 1e3,
    m: 1e6,
    g: 1e9,
    t: 1e12,
    p: 1e15,
    e: 1e18,
    z: 1e21,
};

/**
 * Convert a hashrate given in a unit like `Gh/s`, `TH/s` or `h/s` to H/s.
 *
 * @param value - the hashrate, as number or numeric string
 * @param unit - the unit the value is given in (case-insensitive)
 * @returns the hashrate in H/s, or undefined if the value or the unit can't be parsed
 */
export function toHashesPerSecond(value: unknown, unit: string | undefined): number | undefined {
    const parsed = parseNumber(value);
    const match = /^\s*([kmgtpez]?)h(?:\/s)?\s*$/i.exec(unit ?? '');
    if (parsed === undefined || !match) {
        return undefined;
    }
    return parsed * HASHRATE_UNIT_FACTORS[match[1].toLowerCase()];
}

/**
 * Parse a number that an API may send as number or as numeric string (e.g. BTC amounts like "0.00011940").
 *
 * @param value - the value to parse
 * @returns the number, or undefined if the value isn't a finite number
 */
export function parseNumber(value: unknown): number | undefined {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : undefined;
    }
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

/**
 * The units hashrates are shown and entered in, each 1000 times the one before.
 */
export const hashrateUnits = ['H/s', 'kH/s', 'MH/s', 'GH/s', 'TH/s', 'PH/s', 'EH/s', 'ZH/s'] as const;

/**
 * Split a hashrate in H/s into a value and a fitting unit for editing it. Unlike {@link formatHashrate} the value
 * isn't rounded.
 *
 * @param hashesPerSecond - the hashrate in H/s
 */
export function splitHashrate(hashesPerSecond: number): { value: number; unit: (typeof hashrateUnits)[number] } {
    let index = 0;
    while (hashesPerSecond >= 1000 ** (index + 1) && index < hashrateUnits.length - 1) {
        index++;
    }
    return { value: hashesPerSecond / 1000 ** index, unit: hashrateUnits[index] };
}

/**
 * Format a hashrate in H/s with a fitting unit, e.g. `27.98 TH/s`.
 *
 * @param hashesPerSecond - the hashrate in H/s
 */
export function formatHashrate(hashesPerSecond: number): string {
    let value = hashesPerSecond;
    let index = 0;
    // compare the rounded value: 999999 H/s is "1 MH/s", not "1000 kH/s"
    while (Math.abs(Number(value.toFixed(2))) >= 1000 && index < hashrateUnits.length - 1) {
        value /= 1000;
        index++;
    }
    return `${Number(value.toFixed(2))} ${hashrateUnits[index]}`;
}
