import * as THREE from 'three';
import { CATALOG, getEquipmentType, getFacilityType } from '../catalog/loader';
import { FACILITIES } from './fieldLayout';
import { EquipmentFactory } from './EquipmentFactory';
import { FacilityFactory } from './FacilityFactory';
import { PALETTE } from './materials';
import { registerAsset, clearAssets } from './assetRegistry';
import { createFlareFlame, type FlareFlameHandle } from './FlareShader';

export type BeaconKind = 'ok' | 'warning' | 'failed' | 'fixed';
export interface WellBeaconState {
    kind: BeaconKind;
    rate: number;   // 0..1
}

const BEACON_COLORS: Record<BeaconKind, number> = {
    ok:      0x2f9e64,
    warning: 0xe9c46a,
    failed:  0xc8442a,
    fixed:   0x16a085,
};

export class FieldBuilder extends THREE.Group {
    private wellBeacons = new Map<string, THREE.Mesh>();
    private wellHalos   = new Map<string, THREE.Mesh>();
    private flowlinesByWell = new Map<string, THREE.Line>();
    private pulseTime = 0;
    private flareFlame: FlareFlameHandle | null = null;

    constructor() {
        super();
        this.name = 'field';
        clearAssets();
        this.buildWells();
        this.buildFacilities();
        this.buildPipelines();
    }

    private buildWells(): void {
        for (const w of CATALOG.wells.values()) {
            const eqType = getEquipmentType(w.equipment_type);
            const model = EquipmentFactory.build(eqType.model_key, w);
            model.position.set(w.position_rel.x, 0, w.position_rel.y);
            model.userData.assetName = w.name;
            this.add(model);

            const parts = eqType.parts.map((p) => ({ id: p.id, name: p.name, description: p.description }));
            registerAsset(model, w.id, 'well', parts);

            // Beacon sobre el top del modelo
            const bbox = new THREE.Box3().setFromObject(model);
            const beaconY = bbox.max.y + 6;

            const beacon = this.createBeacon();
            beacon.position.set(0, beaconY, 0);
            model.add(beacon);
            this.wellBeacons.set(w.id, beacon);

            // Halo (solo pozos con anomalía)
            if (w.anomaly) {
                const halo = this.createHalo();
                halo.position.set(0, beaconY, 0);
                halo.visible = false;
                halo.raycast = () => {};
                model.add(halo);
                this.wellHalos.set(w.id, halo);
            }
        }
    }

    private buildFacilities(): void {
        for (const [key, pos] of Object.entries(FACILITIES)) {
            const meshKey = key.startsWith('oil_tank_') ? 'oil_tank' : key;
            const mesh = FacilityFactory.build(meshKey);
            if (!mesh) continue;
            mesh.position.x = pos.x;
            mesh.position.z = pos.y;
            this.add(mesh);

            const facilityType = getFacilityType(meshKey);
            const parts = facilityType.parts.map((p) => ({ id: p.id, name: p.name, description: p.description }));
            registerAsset(mesh, key, 'facility', parts);

            // Llama procedural sobre la tea (D9)
            if (meshKey === 'flare') {
                const flame = createFlareFlame();
                flame.mesh.position.set(0, 116, 0);   // top de la punta del flare
                mesh.add(flame.mesh);
                this.flareFlame = flame;
            }
        }
    }

    private buildPipelines(): void {
        const add = (fromId: string, toId: string, phase: 'oil' | 'gas' | 'water' | 'mixed'): THREE.Line | null => {
            const fromPos = this.posOf(fromId);
            const toPos = this.posOf(toId);
            if (!fromPos || !toPos) return null;
            const color =
                phase === 'oil' ? 0x22c55e :
                    phase === 'gas' ? PALETTE.gold :
                        phase === 'water' ? 0x2f7fd0 :
                            0x4a9eff;
            const geo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(fromPos.x, 2, fromPos.y),
                new THREE.Vector3(toPos.x, 2, toPos.y),
            ]);
            const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
                color, transparent: true, opacity: 0.6,
            }));
            this.add(line);
            return line;
        };

        // Un flowline por productor → manifold (guardamos la referencia)
        for (const w of CATALOG.wells.values()) {
            if (w.lift_type === 'water_injector') continue;
            const line = add(w.id, 'manifold', 'oil');
            if (line) this.flowlinesByWell.set(w.id, line);
        }

        add('manifold', 'separator', 'mixed');
        add('separator', 'oil_tank_1', 'oil');
        add('separator', 'oil_tank_2', 'oil');
        add('separator', 'oil_tank_3', 'oil');
        add('separator', 'water_tank', 'water');
        add('separator', 'flare', 'gas');
        add('water_tank', 'chia', 'water');
    }

    private posOf(id: string): { x: number; y: number } | null {
        const w = CATALOG.wells.get(id);
        if (w) return { x: w.position_rel.x, y: w.position_rel.y };
        const f = (FACILITIES as Record<string, { x: number; y: number }>)[id];
        if (f) return f;
        return null;
    }

    // -------------------- Beacons + Halos --------------------

    private createBeacon(): THREE.Mesh {
        const geo = new THREE.SphereGeometry(2.2, 16, 12);
        const mat = new THREE.MeshStandardMaterial({
            color: BEACON_COLORS.ok,
            emissive: BEACON_COLORS.ok,
            emissiveIntensity: 0.4,
            roughness: 0.4,
            metalness: 0.2,
        });
        const m = new THREE.Mesh(geo, mat);
        m.userData.pulse = false;
        return m;
    }

    private createHalo(): THREE.Mesh {
        const geo = new THREE.SphereGeometry(5.5, 16, 12);
        const mat = new THREE.MeshBasicMaterial({
            color: 0xc8442a,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        return new THREE.Mesh(geo, mat);
    }

    private updateBeacon(beacon: THREE.Mesh, kind: BeaconKind): void {
        const mat = beacon.material as THREE.MeshStandardMaterial;
        const color = BEACON_COLORS[kind];
        mat.color.setHex(color);
        mat.emissive.setHex(color);
        mat.emissiveIntensity = kind === 'ok' ? 0.4 : kind === 'failed' ? 0.8 : 0.7;
        beacon.userData.pulse = kind === 'warning' || kind === 'failed';
    }

    // -------------------- API pública --------------------

    /** Actualiza beacons, halos y flowlines con el estado físico actual */
    setWellStates(states: Map<string, WellBeaconState>): void {
        for (const [wellId, st] of states) {
            const beacon = this.wellBeacons.get(wellId);
            if (beacon) this.updateBeacon(beacon, st.kind);

            const halo = this.wellHalos.get(wellId);
            if (halo) {
                halo.visible = st.kind === 'warning' || st.kind === 'failed';
                const mat = halo.material as THREE.MeshBasicMaterial;
                mat.color.setHex(st.kind === 'failed' ? 0xc8442a : 0xe9c46a);
            }

            const line = this.flowlinesByWell.get(wellId);
            if (line) {
                const mat = line.material as THREE.LineBasicMaterial;
                if (st.kind === 'failed') {
                    mat.opacity = 0.08;
                    mat.color.setHex(0x555555);
                } else {
                    mat.color.setHex(0x22c55e);
                    mat.opacity = 0.25 + 0.55 * Math.min(1, Math.max(0, st.rate));
                }
            }
        }
    }

    setFlareIntensity(factor: number): void {
        this.flareFlame?.setIntensity(0.5 + 0.7 * factor);  // 0.5..1.2
    }
    /** Anima el pulso de beacons warning/failed y halos */
    update(dt: number): void {
        this.pulseTime += dt;
        for (const beacon of this.wellBeacons.values()) {
            if (beacon.userData.pulse) {
                beacon.scale.setScalar(1 + 0.28 * Math.sin(this.pulseTime * 6));
            } else {
                beacon.scale.setScalar(1);
            }
        }
        for (const halo of this.wellHalos.values()) {
            if (halo.visible) {
                halo.scale.setScalar(1 + 0.4 * (0.5 + 0.5 * Math.sin(this.pulseTime * 4)));
            }
        }
        this.flareFlame?.update(this.pulseTime);
    }
}