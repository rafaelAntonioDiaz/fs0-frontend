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
const torus = (r: number, tube: number, m: THREE.Material, x = 0, y = 0, z = 0, rotX = Math.PI / 2) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 24), m);
    t.position.set(x, y, z);
    t.rotation.x = rotX;
    return t;
};
const sphere = (r: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
    s.position.set(x, y, z);
    return s;
};

interface PartSpec { id: string; explode: [number, number, number]; downhole?: boolean; }

function tagPart(group: THREE.Group, spec: PartSpec): THREE.Group {
    group.name = spec.id;
    group.userData.partId = spec.id;
    group.userData.explode_dir = spec.explode;
    if (spec.downhole) group.userData.downhole = true;
    return group;
}

/** Genera una sub-curva de la wellboreCurve entre dos profundidades (para cables, tuberías) */
function subCurve(
    curve: THREE.CatmullRomCurve3,
    yStart: number, yEnd: number, samples = 20,
): THREE.CatmullRomCurve3 {
    const tS = tAtDepth(curve, yStart);
    const tE = tAtDepth(curve, yEnd);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= samples; i++) {
        const t = tS + (tE - tS) * i / samples;
        pts.push(curve.getPoint(t));
    }
    return new THREE.CatmullRomCurve3(pts);
}

// ============================================================
// Beam Pump (11 partes)
// ============================================================
export function buildBeamPump(
    curve: THREE.CatmullRomCurve3,
    wellPos: THREE.Vector3,
): THREE.Group {
    const root = new THREE.Group();
    root.name = 'beam-pump';

    const p1 = tagPart(new THREE.Group(), { id: 'skid_and_foundation', explode: [0, 0, 0] });
    p1.add(box(46, 2.4, 8, mat.steel2, -4, 1.2, 0));
    root.add(p1);

    const p2 = tagPart(new THREE.Group(), { id: 'samson_post', explode: [0, 0, -14] });
    for (const s of [-1, 1]) {
        const leg = box(2, 26, 2, mat.yellow);
        leg.position.set(0, 13, s * 3.2);
        leg.rotation.x = -s * 0.12;
        p2.add(leg);
    }
    p2.add(box(3, 3, 9, mat.yellow, 0, 26, 0));
    root.add(p2);

    const p3 = tagPart(new THREE.Group(), { id: 'walking_beam', explode: [0, 13, 0] });
    const beam = new THREE.Group();
    beam.position.set(0, 28, 0);
    beam.add(box(44, 2.6, 2.4, mat.yellow, 2, 0, 0));
    const pivot = cyl(1.6, 1.6, 6, mat.dark, 12);
    pivot.rotation.x = Math.PI / 2;
    beam.add(pivot);
    p3.add(beam);
    root.add(p3);

    const p4 = tagPart(new THREE.Group(), { id: 'horsehead', explode: [12, 15, 0] });
    const shape = new THREE.Shape();
    shape.moveTo(0, -6);
    shape.absarc(0, 0, 7, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(0, -6);
    const hhMesh = meshWithEdges(new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false }), mat.red);
    hhMesh.position.set(24, 28, -2);
    p4.add(hhMesh);
    root.add(p4);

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

    const p6 = tagPart(new THREE.Group(), { id: 'pitman_arms', explode: [0, 8, 14] });
    for (const s of [-1, 1]) {
        const m = box(1.2, 20, 1.2, mat.dark);
        m.position.set(0, 18, s * 4.2);
        p6.add(m);
    }
    root.add(p6);

    const p7 = tagPart(new THREE.Group(), { id: 'gear_reducer', explode: [-4, 14, -14] });
    p7.add(box(8, 8, 7, mat.steel2, -18, 6, 0));
    const grPin = cyl(1.2, 1.2, 9, mat.dark, 12);
    grPin.rotation.x = Math.PI / 2;
    grPin.position.set(-18, 6, 0);
    p7.add(grPin);
    root.add(p7);

    const p8 = tagPart(new THREE.Group(), { id: 'prime_mover', explode: [-18, 4, 0] });
    const motor = cyl(2.6, 2.6, 7, mat.dark, 16);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(-28, 5, 0);
    p8.add(motor);
    p8.add(box(5, 1.4, 5, mat.steel2, -28, 1.8, 0));
    p8.add(box(8, 6, 1, mat.steel2, -23, 6, 3.6));
    root.add(p8);

    const p9 = tagPart(new THREE.Group(), { id: 'polished_rod_and_stuffing_box', explode: [18, 0, 0] });
    p9.add(cyl(0.5, 0.5, 30, mat.dark, 8, 26, 18, 0));
    p9.add(cyl(2.2, 2.2, 6, mat.steel, 16, 26, 3, 0));
    const wing = cyl(1.4, 1.4, 6, mat.steel, 12, 28, 4.5, 0);
    wing.rotation.z = Math.PI / 2;
    p9.add(wing);
    root.add(p9);

    // 10. Downhole rod pump — sobre la curva
    const p10 = tagPart(new THREE.Group(), { id: 'downhole_rod_pump', explode: [-30, 118, 22], downhole: true });
    {
        const pose = poseAtDepth(curve, -102);
        p10.position.copy(pose.position).sub(wellPos);
        p10.quaternion.copy(pose.quaternion);
        p10.add(cyl(2.6, 2.6, 12, mat.metal_gray, 16));
        p10.add(cyl(3, 3, 1, mat.dark, 16, 0, -6.5, 0));
        p10.add(cyl(3, 3, 1, mat.dark, 16, 0, 6.5, 0));
    }
    root.add(p10);

    // 11. Sucker rod string — sub-curva -5 → -95
    const p11 = tagPart(new THREE.Group(), { id: 'sucker_rod_string', explode: [-36, 96, 22], downhole: true });
    {
        const rodCurve = subCurve(curve, -5, -95, 20);
        // desplazar la curva al espacio local
        const pts = rodCurve.points.map((pt) => pt.clone().sub(wellPos));
        const localCurve = new THREE.CatmullRomCurve3(pts);
        p11.add(new THREE.Mesh(new THREE.TubeGeometry(localCurve, 40, 0.6, 6, false), mat.dark));
    }
    root.add(p11);

    return root;
}

// ============================================================
// ESP (12 partes — 6 surface + 6 downhole)
// ============================================================
export function buildESP(
    curve: THREE.CatmullRomCurve3,
    wellPos: THREE.Vector3,
): THREE.Group {
    const root = new THREE.Group();
    root.name = 'esp';

    // Pad común
    root.add(box(32, 1.4, 32, mat.concrete, 0, 0.7, 0));

    // 1. Casing head
    const p1 = tagPart(new THREE.Group(), { id: 'casing_head', explode: [0, 0, 0] });
    p1.add(cyl(6.7, 6.2, 4, mat.steel, 20, 0, 2, 0));
    p1.add(cyl(5.7, 5.2, 4, mat.steel2, 20, 0, 6, 0));
    root.add(p1);

    // 2. Master valve
    const p2 = tagPart(new THREE.Group(), { id: 'master_valve', explode: [0, 7, 0] });
    p2.add(cyl(4.95, 4.95, 6, mat.steel, 20, 0, 11, 0));
    const mhw = torus(3, 0.35, mat.dark, -7, 11, 0, 0);
    mhw.rotation.y = Math.PI / 2;
    p2.add(mhw);
    const mhstem = cyl(0.6, 0.6, 3, mat.dark, 8, -5.5, 11, 0);
    mhstem.rotation.z = Math.PI / 2;
    p2.add(mhstem);
    root.add(p2);

    // 3. Production tree + cable penetrator
    const p3 = tagPart(new THREE.Group(), { id: 'production_tree', explode: [0, 14, 0] });
    p3.add(cyl(4.45, 4.45, 8, mat.steel2, 20, 0, 18, 0));
    p3.add(cyl(4.45, 4.45, 8, mat.steel, 20, 0, 26, 0));
    p3.add(box(2.4, 2.4, 6, mat.red, 0, 16, 5));
    root.add(p3);

    // 4. Wing valve
    const p4 = tagPart(new THREE.Group(), { id: 'wing_valve', explode: [16, 18, 0] });
    const wvPipe = cyl(1.4, 1.4, 14, mat.steel, 12, 8, 18, 0);
    wvPipe.rotation.z = Math.PI / 2;
    p4.add(wvPipe);
    p4.add(box(4, 4, 4, mat.steel2, 10, 18, 0));
    p4.add(torus(2.6, 0.35, mat.dark, 10, 22, 0));
    root.add(p4);

    // 5. Tree cap + gauge
    const p5 = tagPart(new THREE.Group(), { id: 'tree_cap', explode: [0, 22, 0] });
    p5.add(cyl(3.95, 3.95, 4, mat.steel, 20, 0, 32, 0));
    p5.add(cyl(2.2, 2.2, 1, mat.steel2, 20, 0, 34.5, 0));
    p5.add(sphere(1.6, new THREE.MeshStandardMaterial({ color: 0x2f9e64, emissive: 0x2f9e64, emissiveIntensity: 0.3 }), 0, 36.5, 0));
    root.add(p5);

    // 6. VSD
    const p6 = tagPart(new THREE.Group(), { id: 'vsd', explode: [-16, 6, 12] });
    p6.add(box(10, 14, 6, mat.steel, -14, 7, 6));
    p6.add(box(6, 4, 0.4, new THREE.MeshBasicMaterial({ color: 0x14212a }), -14, 10, 9.2));
    p6.add(box(12, 1.4, 8, mat.steel2, -14, 0.7, 6));
    root.add(p6);

    // 7. Flat power cable — sub-curva -5 → -82 (hasta la parte superior del motor)
    const p7 = tagPart(new THREE.Group(), { id: 'flat_power_cable', explode: [-36, 84, 0], downhole: true });
    {
        const cableCurve = subCurve(curve, -5, -82, 20);
        const pts = cableCurve.points.map((pt) => pt.clone().sub(wellPos));
        const localCurve = new THREE.CatmullRomCurve3(pts);
        // radial 4 → forma de "cable plano" (aspecto de cinta)
        p7.add(new THREE.Mesh(new THREE.TubeGeometry(localCurve, 40, 0.5, 4, false), mat.cable_black));
    }
    root.add(p7);

    // 8. Multistage pump — centro -63, height 16
    const p8 = tagPart(new THREE.Group(), { id: 'multistage_pump', explode: [18, 22, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -63);
        p8.position.copy(pose.position).sub(wellPos);
        p8.quaternion.copy(pose.quaternion);
        p8.add(cyl(2.7, 2.7, 16, mat.metal_gray, 18));
        for (let k = 1; k < 8; k++) p8.add(cyl(2.95, 2.95, 0.5, mat.dark, 18, 0, -8 + k * 2, 0));
    }
    root.add(p8);

    // 9. Intake + gas separator — centro -73.5
    const p9 = tagPart(new THREE.Group(), { id: 'intake_gas_separator', explode: [18, 10, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -73.5);
        p9.position.copy(pose.position).sub(wellPos);
        p9.quaternion.copy(pose.quaternion);
        p9.add(cyl(2.7, 2.7, 5, mat.metal_gray_light, 18));
        for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            p9.add(box(0.6, 2.4, 0.6, mat.dark, Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7));
        }
    }
    root.add(p9);

    // 10. Seal section — centro -79
    const p10 = tagPart(new THREE.Group(), { id: 'seal_section', explode: [18, 0, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -79);
        p10.position.copy(pose.position).sub(wellPos);
        p10.quaternion.copy(pose.quaternion);
        p10.add(cyl(2.6, 2.6, 6, mat.metal_gray_dark, 18));
        for (let k = 1; k < 4; k++) p10.add(cyl(3.1, 3.1, 0.9, mat.steel2, 18, 0, -3 + k * 1.5, 0));
    }
    root.add(p10);

    // 11. Submersible motor — centro -90
    const p11 = tagPart(new THREE.Group(), { id: 'submersible_motor', explode: [18, -12, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -90);
        p11.position.copy(pose.position).sub(wellPos);
        p11.quaternion.copy(pose.quaternion);
        p11.add(cyl(2.7, 2.7, 16, mat.metal_gray_dark, 18));
        for (let k = 1; k < 6; k++) p11.add(cyl(2.9, 2.9, 0.6, mat.dark, 18, 0, -8 + k * 2.7, 0));
    }
    root.add(p11);

    // 12. Downhole sensor — centro -99.5
    const p12 = tagPart(new THREE.Group(), { id: 'downhole_sensor', explode: [18, -24, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -99.5);
        p12.position.copy(pose.position).sub(wellPos);
        p12.quaternion.copy(pose.quaternion);
        p12.add(cyl(2.3, 2.3, 3, mat.accent_teal, 16));
    }
    root.add(p12);

    return root;
}

// ============================================================
// Gas Lift (6 partes — 3 surface + 3 downhole)
// ============================================================
export function buildGasLift(
    curve: THREE.CatmullRomCurve3,
    wellPos: THREE.Vector3,
): THREE.Group {
    const root = new THREE.Group();
    root.name = 'gas-lift';

    root.add(box(32, 1.4, 32, mat.concrete, 0, 0.7, 0));

    // 1. Injection tree
    const p1 = tagPart(new THREE.Group(), { id: 'injection_tree', explode: [0, 12, 0] });
    p1.add(cyl(6.5, 6.0, 4, mat.steel, 20, 0, 2, 0));
    p1.add(cyl(5.0, 4.6, 5, mat.steel2, 20, 0, 7, 0));
    p1.add(cyl(4.0, 4.0, 8, mat.steel, 20, 0, 14, 0));
    p1.add(cyl(4.0, 4.0, 6, mat.steel, 20, 0, 22, 0));
    p1.add(box(3, 3, 3, mat.red, 0, 26, 0));
    root.add(p1);

    // 2. HP gas line (entra desde el costado)
    const p2 = tagPart(new THREE.Group(), { id: 'hp_gas_line', explode: [-14, 4, 0] });
    const hpg = cyl(1.4, 1.4, 20, mat.pipe, 16, -12, 14, 0);
    hpg.rotation.z = Math.PI / 2;
    p2.add(hpg);
    p2.add(cyl(2.0, 2.0, 3, mat.steel2, 16, -2, 14, 0));
    root.add(p2);

    // 3. Flow regulator (choke)
    const p3 = tagPart(new THREE.Group(), { id: 'flow_regulator', explode: [-6, 6, 0] });
    p3.add(box(4, 4, 4, mat.steel2, -8, 14, 0));
    p3.add(box(2.5, 2.5, 2.5, mat.red, -8, 17, 0));
    const chokeWheel = torus(2, 0.3, mat.dark, -8, 20, 0, 0);
    chokeWheel.rotation.x = 0;
    p3.add(chokeWheel);
    root.add(p3);

    // 4. Gas lift valve — mandril a -60
    const p4 = tagPart(new THREE.Group(), { id: 'gas_lift_valve', explode: [16, -40, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -60);
        p4.position.copy(pose.position).sub(wellPos);
        p4.quaternion.copy(pose.quaternion);
        p4.add(cyl(0.9, 0.9, 2.5, mat.metal_gray, 12, 1.4, 0, 0));
    }
    root.add(p4);

    // 5. Mandrel — a -58
    const p5 = tagPart(new THREE.Group(), { id: 'mandrel', explode: [10, -42, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -58);
        p5.position.copy(pose.position).sub(wellPos);
        p5.quaternion.copy(pose.quaternion);
        p5.add(cyl(2.0, 2.0, 4, mat.steel2, 16));
        p5.add(cyl(2.4, 2.4, 0.8, mat.dark, 16, 0, 2, 0));
        p5.add(cyl(2.4, 2.4, 0.8, mat.dark, 16, 0, -2, 0));
    }
    root.add(p5);

    // 6. Packer — a -70
    const p6 = tagPart(new THREE.Group(), { id: 'packer', explode: [0, -60, 0], downhole: true });
    {
        const pose = poseAtDepth(curve, -70);
        p6.position.copy(pose.position).sub(wellPos);
        p6.quaternion.copy(pose.quaternion);
        p6.add(cyl(2.8, 2.8, 4, mat.dark, 16));
        p6.add(cyl(3.4, 3.4, 1.2, mat.red, 16, 0, 1.5, 0));
        p6.add(cyl(3.4, 3.4, 1.2, mat.red, 16, 0, -1.5, 0));
    }
    root.add(p6);

    return root;
}

// ============================================================
// Water Injector (4 partes — todas surface)
// ============================================================
export function buildWaterInjector(
    _curve: THREE.CatmullRomCurve3,
    _wellPos: THREE.Vector3,
): THREE.Group {
    const root = new THREE.Group();
    root.name = 'water-injector';

    root.add(box(32, 1.4, 32, mat.concrete, 0, 0.7, 0));

    // 1. Injection wellhead
    const p1 = tagPart(new THREE.Group(), { id: 'injection_wellhead', explode: [0, 14, 0] });
    p1.add(cyl(6.5, 6.0, 4, mat.steel, 20, 0, 2, 0));
    p1.add(cyl(5.0, 4.6, 6, mat.steel2, 20, 0, 7, 0));
    p1.add(cyl(4.0, 4.0, 5, mat.steel, 20, 0, 12.5, 0));
    p1.add(cyl(3.5, 3.5, 3, mat.steel2, 20, 0, 16.5, 0));
    p1.add(sphere(1.4, mat.accent_teal, 0, 19, 0));
    root.add(p1);

    // 2. Pump skid
    const p2 = tagPart(new THREE.Group(), { id: 'pump_skid', explode: [-10, 0, 10] });
    p2.add(box(18, 2, 10, mat.steel2, -18, 2.4, 0));
    p2.add(box(4, 2.6, 10, mat.concrete, -18, 1.3, 0));
    root.add(p2);

    // 3. Injection pump
    const p3 = tagPart(new THREE.Group(), { id: 'injection_pump', explode: [-14, 14, 0] });
    const pump = cyl(3, 3, 12, mat.blue_pump, 16, -18, 5, 0);
    pump.rotation.z = Math.PI / 2;
    p3.add(pump);
    const pumpMotor = cyl(2.4, 2.4, 6, mat.dark, 16, -27, 5, 0);
    pumpMotor.rotation.z = Math.PI / 2;
    p3.add(pumpMotor);
    root.add(p3);

    // 4. Flow meter and choke
    const p4 = tagPart(new THREE.Group(), { id: 'flow_meter', explode: [0, 8, 14] });
    const fm = cyl(1.6, 1.6, 8, mat.steel, 12, -8, 5, 0);
    fm.rotation.z = Math.PI / 2;
    p4.add(fm);
    p4.add(box(3, 3, 3, mat.red, -6, 5, 0));
    p4.add(box(1.2, 1.2, 0.4, new THREE.MeshBasicMaterial({ color: 0x14212a }), -6, 8, 0));
    root.add(p4);

    return root;
}

// ============================================================
// Dispatcher
// ============================================================
export class EquipmentFactory {
    static build(modelKey: string, well: WellConfig): THREE.Group {
        const curve = wellboreCurveForWell(well);
        const wellPos = new THREE.Vector3(well.position_rel.x, 0, well.position_rel.y);

        switch (modelKey) {
            case 'beam_pump':      return buildBeamPump(curve, wellPos);
            case 'esp':            return buildESP(curve, wellPos);
            case 'gas_lift':       return buildGasLift(curve, wellPos);
            case 'water_injector': return buildWaterInjector(curve, wellPos);
            default:
                console.warn(`EquipmentFactory: unknown modelKey "${modelKey}", using ESP placeholder`);
                return buildESP(curve, wellPos);
        }
    }
}
