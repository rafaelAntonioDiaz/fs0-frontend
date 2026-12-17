import { parse } from 'yaml';
import type { EquipmentType, FacilityType, WellConfig } from './types';

const equipmentModules = import.meta.glob('./equipment_types/*.yml', {
    query: '?raw', import: 'default', eager: true,
});
const facilityModules = import.meta.glob('./facility_types/*.yml', {
    query: '?raw', import: 'default', eager: true,
});
const wellModules = import.meta.glob('./wells/*.yml', {
    query: '?raw', import: 'default', eager: true,
});

/** Normaliza el valor que devuelve Vite/Vitest a un string crudo. */
function raw(mod: unknown, path: string): string {
    if (typeof mod === 'string') return mod;
    if (mod && typeof mod === 'object' && 'default' in mod) {
        const d = (mod as { default: unknown }).default;
        if (typeof d === 'string') return d;
    }
    // Último recurso: log y error explícito
    console.error(`[catalog] shape inesperado en ${path}:`, typeof mod, mod);
    throw new Error(`Unexpected module shape for ${path} (got ${typeof mod})`);
}

function loadMap<T extends { id: string }>(modules: Record<string, unknown>): Map<string, T> {
    const out = new Map<string, T>();
    for (const [path, mod] of Object.entries(modules)) {
        const content = raw(mod, path);
        if (!content || content.trim() === '') {
            throw new Error(`Archivo YAML vacío: ${path}`);
        }
        let data: T;
        try {
            data = parse(content) as T;
        } catch (e) {
            throw new Error(`YAML inválido en ${path}: ${(e as Error).message}; inicia: ${content.slice(0, 80)}`);
        }
        if (!data?.id) {
            throw new Error(
                `Falta 'id' en ${path}. Keys obtenidas: ${Object.keys(data ?? {}).join(', ') || '(ninguna)'}. ` +
                `Inicio del contenido: ${content.slice(0, 100).replace(/\n/g, '\\n')}`,
            );
        }
        out.set(data.id, data);
    }
    return out;
}

export const CATALOG = {
    equipmentTypes: loadMap<EquipmentType>(equipmentModules),
    facilityTypes:  loadMap<FacilityType>(facilityModules),
    wells:          loadMap<WellConfig>(wellModules),
};

export function getEquipmentType(id: string): EquipmentType {
    const e = CATALOG.equipmentTypes.get(id);
    if (!e) throw new Error(`Equipment type not found: ${id}`);
    return e;
}
export function getFacilityType(id: string): FacilityType {
    const e = CATALOG.facilityTypes.get(id);
    if (!e) throw new Error(`Facility type not found: ${id}`);
    return e;
}
export function getWell(id: string): WellConfig {
    const e = CATALOG.wells.get(id);
    if (!e) throw new Error(`Well not found: ${id}`);
    return e;
}