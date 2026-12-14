export type UnitSystem = 'field' | 'metric';

interface Conversion {
    factor: number;
    fieldLabel: string;
    metricLabel: string;
    decimals: number;
}

const CONVERSIONS: Record<string, Conversion> = {
    oil_bbl:   { factor: 0.158987, fieldLabel: 'bbl',  metricLabel: 'm³',  decimals: 1 },
    gas_mscf:  { factor: 28.3168,  fieldLabel: 'mscf', metricLabel: 'm³',  decimals: 1 },
    water_bbl: { factor: 0.158987, fieldLabel: 'bbl',  metricLabel: 'm³',  decimals: 1 },
    bhp_psi:   { factor: 6.89476,  fieldLabel: 'psi',  metricLabel: 'kPa', decimals: 0 },
    whp_psi:   { factor: 6.89476,  fieldLabel: 'psi',  metricLabel: 'kPa', decimals: 0 },
};

export function convert(value: number, metric: string, system: UnitSystem): number {
    const c = CONVERSIONS[metric];
    if (!c) return value;
    return system === 'field' ? value : value * c.factor;
}

export function label(metric: string, system: UnitSystem): string {
    const c = CONVERSIONS[metric];
    if (!c) return metric;
    return system === 'field' ? c.fieldLabel : c.metricLabel;
}

export function decimals(metric: string): number {
    return CONVERSIONS[metric]?.decimals ?? 2;
}