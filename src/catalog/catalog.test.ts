import { describe, it, expect } from 'vitest';
import { CATALOG } from './loader';
import { buildModelFromCatalog } from '../model/PhysicsModel';

describe('catálogo YAML', () => {
    it('carga 4 equipment_types', () => {
        expect(CATALOG.equipmentTypes.size).toBe(4);
        expect([...CATALOG.equipmentTypes.keys()].sort()).toEqual(
            ['beam_pump', 'esp', 'gas_lift', 'water_injector']
        );
    });

    it('carga 7 facility_types', () => {
        expect(CATALOG.facilityTypes.size).toBe(7);
    });

    it('carga 6 wells con los 6 dioses muiscas', () => {
        expect(CATALOG.wells.size).toBe(6);
        const expected = ['Bachué', 'Bochica', 'Chibchacum', 'Chía', 'Chiminigagua', 'Nencatacoa'];
        const names = [...CATALOG.wells.values()].map(w => w.name);
        expect(names.sort()).toEqual(expected.sort());
    });

    it('cada well referencia un equipment_type existente', () => {
        for (const w of CATALOG.wells.values()) {
            expect(CATALOG.equipmentTypes.has(w.equipment_type)).toBe(true);
        }
    });

    it('ESP tiene el cable plano como parte desmontable', () => {
        const esp = CATALOG.equipmentTypes.get('esp')!;
        const cable = esp.parts.find(p => p.id === 'flat_power_cable');
        expect(cable).toBeDefined();
        expect(cable!.downhole).toBe(true);
        expect(cable!.name.toLowerCase()).toContain('cable');
    });

    it('beam pump tiene 11 partes, incluidas las 2 downhole', () => {
        const bp = CATALOG.equipmentTypes.get('beam_pump')!;
        expect(bp.parts.length).toBe(11);
        expect(bp.parts.filter(p => p.downhole).length).toBe(2);
    });
});

describe('PhysicsModel — CA-FS-V11 / V12', () => {
    const wells = [...CATALOG.wells.values()];
    const model = buildModelFromCatalog(wells);
    const chib = CATALOG.wells.get('chibchacum')!;

    it('CA-FS-V11: año 0 — oil = initial_oil_bopd', () => {
        const s = model.wellState(chib, 0);
        expect(s.oil).toBeCloseTo(1400, 0);       // oil inicial = q0
        expect(s.wc).toBeCloseTo(0.30, 2);
        expect(s.gross).toBeCloseTo(2000, 0);     // líquido = q0/(1−0.30)
        expect(s.down).toBe(false);
    });

    it('CA-FS-V11: año 15 — water cut llega a ~90% en pozos inundados', () => {
        const s = model.wellState(chib, 15);
        expect(s.wc).toBeGreaterThan(0.85);
    });

    it('CA-FS-V11: anomalía del ESP — falla año 10 sin optimizar', () => {
        model.setOptimised(false);
        const s = model.wellState(chib, 10);
        expect(s.down).toBe(true);
        expect(s.oil).toBe(0);
    });

    it('CA-FS-V11: vibración crece con el año (onset=3, fail=9)', () => {
        model.setOptimised(false);
        const y2 = model.wellState(chib, 2).vib;
        const y6 = model.wellState(chib, 6).vib;
        const y8 = model.wellState(chib, 8).vib;
        expect(y6).toBeGreaterThan(y2);
        expect(y8).toBeGreaterThan(y6);
    });

    it('CA-FS-V12: optimización evita la falla del año 10', () => {
        model.setOptimised(true, 5);
        const s = model.wellState(chib, 10);
        expect(s.down).toBe(false);
        expect(s.oil).toBeGreaterThan(0);
        expect(s.vib).toBeLessThan(0.25);
    });

    it('CA-FS-V12: optimización sube el aceite del campo a año 10 vs base', () => {
        model.setOptimised(false);
        const base = model.fieldAt(10);
        const opt  = model.fieldAtWithOptimisation(10, true, 5);
        expect(opt.oil).toBeGreaterThan(base.oil);
    });

    it('fieldAt año 0: aceite total = suma de initial_oil_bopd', () => {
        const f = model.fieldAt(0);
        // 1800 + 1400 + 800 + 700 + 600 = 5300 bbl/d
        expect(f.oil).toBeCloseTo(5300, 0);
    });
});