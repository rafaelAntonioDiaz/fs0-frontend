import * as THREE from 'three';
import { mat, meshWithEdges } from './materials';
import type { WellConfig } from '../catalog/types';
import { wellboreCurveForWell, tAtDepth, poseAtDepth } from './wellboreCurves';

const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const b = meshWithEdges(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    return b;
};
const cyl = (r1: number, r2: number, h: number, m: THREE.Material, seg = 24, x = 0, y = 0, z = 0) => {
    const c = meshWithEdges(new THREE.CylinderGeometry(r1, r2, h, seg), m);
    c.position.set(x, y, z);
    return c;
};

interface PartSpec { id: string; explode: [number, number, number]; downhole?: boolean; }

function tagPart(group: THREE.Group, spec: PartSpec): THREE.Group {
    group.name = spec.id;
    group.userData.partId = spec.id;
    group.userData.explode_dir = spec.explode;
    if (spec.downhole) group.userData.downhole = true;
    return group;
}

// ---------- Beam Pump (11 partes) ----------
export function buildBeamPump(
    curve: THREE.CatmullRomCurve3,
    wellPos: THREE.Vector3,
): THREE.Group {
    const root = new THREE.Group();
    root.name = 'beam-pump';

    // 1. Skid and foundation
    const p1 = tagPart(new THREE.Group(), { id: 'skid_and_foundation', explode: [0, 0, 0] });
    p1.add(box(46, 2.4, 8, mat.steel2, -4, 1.2, 0));
    root.add(p1);

    // 2. Samson post
    const p2 = tagPart(new THREE.Group(), { id: 'samson_post', explode: [0, 0, -14] });
    for (const s of [-1, 1]) {
        const leg = box(2, 26, 2, mat.yellow);
        leg.position.set(0, 13, s * 3.2);
        leg.rotation.x = -s * 0.12;
        p2.add(leg);
    }
    p2.add(box(3, 3, 9, mat.yellow, 0, 26, 0));
    root.add(p2);

    // 3. Walking beam
    const p3 = tagPart(new THREE.Group(), { id: 'walking_beam', explode: [0, 13, 0] });
    const beam = new THREE.Group();
    beam.position.set(0, 28, 0);
    beam.add(box(44, 2.6, 2.4, mat.yellow, 2, 0, 0));
    const pivot = cyl(1.6, 1.6, 6, mat.dark, 12);
    pivot.rotation.x = Math.PI / 2;
    beam.add(pivot);
    p3.add(beam);
    root.add(p3);

    // 4. Horsehead
    const p4 = tagPart(new THREE.Group(), { id: 'horsehead', explode: [12, 15, 0] });
    const shape = new THREE.Shape();
    shape.moveTo(0, -6);
    shape.absarc(0, 0, 7, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(0, -6);
    const hhMesh = meshWithEdges(
        new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false }),
        mat.red,
    );
    hhMesh.position.set(24, 28, -2);
    p4.add(hhMesh);
    root.add(p4);

    // 5. Crank and counterweights
    const p5 = tagPart(new THREE.Group(), { id: 'crank_and_counterweights', explode: [-4, 0, 18] });
    const crank = new THREE.Group();
    crank.position.set(-18, 9, 0);
    for (const s of [-1, 1]) {
        crank.add(box(14, 2.4, 1.2, mat.dark, -3, 0, s * 5));
        crank.add(box(8, 6, 1.6, mat.dark, -9, 0, s * 5));
    }
    const crankPin = cyl(2.2, 2.2, 12, mat.steel2, 16);
    crankPin.rotation.x = Math.PI / 2;
    crank.add(crankPin);
    p5.add(crank);
    root.add(p5);

    // 6. Pitman arms
    const p6 = tagPart(new THREE.Group(), { id: 'pitman_arms', explode: [0, 8, 14] });
    for (const s of [-1, 1]) {
        const m = box(1.2, 20, 1.2, mat.dark);
        m.position.set(0, 18, s * 4.2);
        p6.add(m);
    }
    root.add(p6);

    // 7. Gear reducer
    const p7 = tagPart(new THREE.Group(), { id: 'gear_reducer', explode: [-4, 14, -14] });
    p7.add(box(8, 8, 7, mat.steel2, -18, 6, 0));
    const grPin = cyl(1.2, 1.2, 9, mat.dark, 12);
    grPin.rotation.x = Math.PI / 2;
    grPin.position.set(-18, 6, 0);
    p7.add(grPin);
    root.add(p7);

    // 8. Prime mover
    const p8 = tagPart(new THREE.Group(), { id: 'prime_mover', explode: [-18, 4, 0] });
    const motor = cyl(2.6, 2.6, 7, mat.dark, 16);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-28, 5, 0);
    p8.add(motor);
    p8.add(box(5, 1.4, 5, mat.steel2, -28, 1.8, 0));
    p8.add(box(8, 6, 1, mat.steel2, -23, 6, 3.6));
    root.add(p8);

    // 9. Polished rod and stuffing box
    const p9 = tagPart(new THREE.Group(), { id: 'polished_rod_and_stuffing_box', explode: [18, 0, 0] });
    p9.add(cyl(0.5, 0.5, 30, mat.dark, 8, 26, 18, 0));
    p9.add(cyl(2.2, 2.2, 6, mat.steel, 16, 26, 3, 0));
    const wing = cyl(1.4, 1.4, 6, mat.steel, 12, 28, 4.5, 0);
    wing.rotation.z = Math.PI / 2;
    p9.add(wing);
    root.add(p9);

    // 10. Downhole rod pump — posicionado en la curva a depth -102
    const p10 = tagPart(new THREE.Group(), { id: 'downhole_rod_pump', explode: [-30, 118, 22], downhole: true });
    {
        const pose = poseAtDepth(curve, -102);
        p10.position.copy(pose.position).sub(wellPos);
        p10.quaternion.copy(pose.quaternion);
        p10.add(cyl(2.6, 2.6, 12, mat.metal_gray, 16, 0, 0, 0));
        p10.add(cyl(3, 3, 1, mat.dark, 16, 0, -6.5, 0));
        p10.add(cyl(3, 3, 1, mat.dark, 16, 0, 6.5, 0));
    }
    root.add(p10);

    // 11. Sucker rod string — TubeGeometry a lo largo de la curva (-5 a -95)
    const p11 = tagPart(new THREE.Group(), { id: 'sucker_rod_string', explode: [-36, 96, 22], downhole: true });
    {
        const tStart = tAtDepth(curve, -5);
        const tEnd   = tAtDepth(curve, -95);
        const pts: THREE.Vector3[] = [];
        const N = 20;
        for (let i = 0; i <= N; i++) {
            const t = tStart + (tEnd - tStart) * i / N;
            pts.push(curve.getPoint(t).clone().sub(wellPos));
        }
        const rodCurve = new THREE.CatmullRomCurve3(pts);
        const rodGeo = new THREE.TubeGeometry(rodCurve, 40, 0.6, 6, false);
        p11.add(new THREE.Mesh(rodGeo, mat.dark));
    }
    root.add(p11);

    return root;
}

// ---------- Placeholders para D4 (ESP, gas lift, injector) ----------
function buildPlaceholderWell(label: string): THREE.Group {
    const root = new THREE.Group();
    root.name = `placeholder-${label}`;
    root.add(box(10, 1.5, 10, mat.concrete, 0, 0.75, 0));
    root.add(cyl(4, 3.5, 8, mat.steel, 16, 0, 5, 0));
    root.add(cyl(2.5, 2.5, 4, mat.steel2, 16, 0, 11, 0));
    return root;
}

// ---------- Dispatcher ----------
export class EquipmentFactory {
    static build(modelKey: string, well: WellConfig): THREE.Group {
        const curve = wellboreCurveForWell(well);
        const wellPos = new THREE.Vector3(well.position_rel.x, 0, well.position_rel.y);

        switch (modelKey) {
            case 'beam_pump':      return buildBeamPump(curve, wellPos);
            case 'esp':            return buildPlaceholderWell('esp');        // D4
            case 'gas_lift':       return buildPlaceholderWell('gas_lift');   // D4
            case 'water_injector': return buildPlaceholderWell('injector');   // D4
            default:
                console.warn(`EquipmentFactory: unknown modelKey "${modelKey}", using placeholder`);
                return buildPlaceholderWell(modelKey);
        }
    }
}