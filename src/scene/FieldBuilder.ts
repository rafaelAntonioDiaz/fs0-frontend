import * as THREE from 'three';
import { CATALOG, getEquipmentType } from '../catalog/loader';
import { FACILITIES } from './fieldLayout';
import { EquipmentFactory } from './EquipmentFactory';
import { mat, meshWithEdges, PALETTE } from './materials';

export class FieldBuilder extends THREE.Group {
    constructor() {
        super();
        this.name = 'field';
        this.buildGrid();
        this.buildWells();
        this.buildFacilities();
        this.buildPipelines();
    }

    private buildGrid(): void {
        const grid = new THREE.GridHelper(600, 60, PALETTE.navy3, PALETTE.navy2);
        grid.position.y = 0.05;
        this.add(grid);
    }

    private buildWells(): void {
        for (const w of CATALOG.wells.values()) {
            const eqType = getEquipmentType(w.equipment_type);
            const model = EquipmentFactory.build(eqType.model_key, w);
            model.position.set(w.position_rel.x, 0, w.position_rel.y);
            this.add(model);
        }
    }

    private buildFacilities(): void {
        for (const [key, pos] of Object.entries(FACILITIES)) {
            const mesh = simpleFacilityMesh(key);
            if (!mesh) continue;
            mesh.position.set(pos.x, 0, pos.y);
            this.add(mesh);
        }
    }

    private buildPipelines(): void {
        // Líneas simples (el detalle real llega en D10 con ParticleFlow instanciado)
        const add = (fromId: string, toId: string, phase: 'oil' | 'gas' | 'water' | 'mixed') => {
            const fromPos = this.posOf(fromId);
            const toPos = this.posOf(toId);
            if (!fromPos || !toPos) return;
            const color =
                phase === 'oil' ? 0x22c55e :
                    phase === 'gas' ? PALETTE.gold :
                        phase === 'water' ? 0x2f7fd0 :
                            0x4a9eff;
            const geo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(fromPos.x, 2, fromPos.y),
                new THREE.Vector3(toPos.x, 2, toPos.y),
            ]);
            const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 }));
            this.add(line);
        };

        for (const w of CATALOG.wells.values()) {
            if (w.lift_type === 'water_injector') continue;
            add(w.id, 'manifold', 'oil');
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
}

function simpleFacilityMesh(key: string): THREE.Mesh | null {
    switch (key) {
        case 'manifold': {
            const m = meshWithEdges(new THREE.BoxGeometry(26, 2, 14), mat.steel2);
            m.position.y = 1;
            return m;
        }
        case 'separator': {
            const g = new THREE.CylinderGeometry(9, 9, 46, 32);
            g.rotateZ(Math.PI / 2);
            const m = meshWithEdges(g, mat.tank);
            m.position.y = 13;
            return m;
        }
        case 'oil_tank_1':
        case 'oil_tank_2':
        case 'oil_tank_3': {
            const m = meshWithEdges(new THREE.CylinderGeometry(16, 16, 30, 40), mat.tank);
            m.position.y = 15;
            return m;
        }
        case 'water_tank': {
            const m = meshWithEdges(new THREE.CylinderGeometry(12, 12, 22, 32), mat.tank_water);
            m.position.y = 11;
            return m;
        }
        case 'flare': {
            const m = meshWithEdges(new THREE.CylinderGeometry(2.6, 3.6, 110, 16), mat.steel);
            m.position.y = 55;
            return m;
        }
        case 'control_room': {
            const m = meshWithEdges(new THREE.BoxGeometry(44, 18, 28), mat.concrete_building);
            m.position.y = 9;
            return m;
        }
        case 'compressor': {
            const m = meshWithEdges(new THREE.BoxGeometry(30, 8, 16), mat.steel2);
            m.position.y = 4;
            return m;
        }
        default:
            return null;
    }
}