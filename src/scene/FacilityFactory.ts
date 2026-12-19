import * as THREE from 'three';
import { mat, meshWithEdges } from './materials';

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

interface PartSpec { id: string; explode: [number, number, number]; }

function tagPart(group: THREE.Group, spec: PartSpec): THREE.Group {
    group.name = spec.id;
    group.userData.partId = spec.id;
    group.userData.explode_dir = spec.explode;
    return group;
}

// Material local para envolventes con DoubleSide (ver interior en explode)
const shellMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    roughness: 0.7,
    side: THREE.DoubleSide,
});
const waterShellMat = new THREE.MeshStandardMaterial({
    color: 0xd8e6f0,
    roughness: 0.7,
    side: THREE.DoubleSide,
});

// ============================================================
// Manifold (4 partes)
// ============================================================
function buildManifold(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'manifold';

    const p1 = tagPart(new THREE.Group(), { id: 'skid', explode: [0, 0, 0] });
    p1.add(box(26, 2, 14, mat.steel2, 0, 1, 0));
    root.add(p1);

    const p2 = tagPart(new THREE.Group(), { id: 'header', explode: [0, 10, 0] });
    const hdr = cyl(2.4, 2.4, 22, mat.pipe, 16, 0, 5, 0);
    hdr.rotation.z = Math.PI / 2;
    p2.add(hdr);
    root.add(p2);

    const p3 = tagPart(new THREE.Group(), { id: 'diverter_valves', explode: [0, 22, 0] });
    for (let i = 0; i < 5; i++) {
        p3.add(box(2.8, 4, 2.8, mat.red, -9 + i * 4.5, 8.5, 0));
    }
    root.add(p3);

    const p4 = tagPart(new THREE.Group(), { id: 'pressure_transmitters', explode: [0, 30, 6] });
    for (let i = 0; i < 5; i++) {
        p4.add(cyl(0.8, 0.8, 3, mat.dark, 8, -9 + i * 4.5, 12, 2));
    }
    root.add(p4);

    return root;
}

// ============================================================
// Separator (9 partes)
// ============================================================
function buildSeparator(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'separator';

    // 1. Saddles
    const p1 = tagPart(new THREE.Group(), { id: 'saddles', explode: [0, 0, 0] });
    for (const s of [-1, 1]) {
        p1.add(box(4, 6, 14, mat.steel2, s * 14, 3, 0));
    }
    root.add(p1);

    // 2. Pressure shell (cuerpo horizontal + cabezas semiesféricas)
    const p2 = tagPart(new THREE.Group(), { id: 'pressure_shell', explode: [0, 34, 0] });
    const shell = cyl(9, 9, 46, mat.tank, 32, 0, 13, 0);
    shell.rotation.z = Math.PI / 2;
    p2.add(shell);
    for (const s of [-1, 1]) {
        const head = new THREE.Mesh(
            new THREE.SphereGeometry(9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
            mat.tank,
        );
        head.rotation.z = -s * Math.PI / 2;
        head.position.set(s * 23, 13, 0);
        p2.add(head);
    }
    root.add(p2);

    // 3. Inlet diverter
    const p3 = tagPart(new THREE.Group(), { id: 'inlet_diverter', explode: [0, 0, 0] });
    p3.add(box(1, 12, 12, mat.red, 17, 13, 0));
    root.add(p3);

    // 4. Weir plate
    const p4 = tagPart(new THREE.Group(), { id: 'weir_plate', explode: [0, 0, 0] });
    p4.add(box(0.8, 9, 15, mat.steel2, -8, 9.5, 0));
    root.add(p4);

    // 5. Water layer
    const p5 = tagPart(new THREE.Group(), { id: 'water_layer', explode: [0, 0, 0] });
    p5.add(box(30, 4, 15, mat.water, 4, 6.5, 0));
    root.add(p5);

    // 6. Oil layer
    const p6 = tagPart(new THREE.Group(), { id: 'oil_layer', explode: [0, 0, 0] });
    p6.add(box(42, 4, 15.5, mat.oil, 0, 10.5, 0));
    root.add(p6);

    // 7. Mist extractor
    const p7 = tagPart(new THREE.Group(), { id: 'mist_extractor', explode: [0, 8, 0] });
    p7.add(box(6, 5, 12, mat.steel2, -16, 18, 0));
    root.add(p7);

    // 8. Sight glass
    const p8 = tagPart(new THREE.Group(), { id: 'sight_glass', explode: [0, 4, 18] });
    p8.add(box(1.2, 10, 2, mat.glass, 5, 13, 9.2));
    root.add(p8);

    // 9. Relief valve
    const p9 = tagPart(new THREE.Group(), { id: 'relief_valve', explode: [0, 44, 0] });
    p9.add(cyl(1.4, 1.4, 6, mat.red, 12, -10, 25, 0));
    root.add(p9);

    return root;
}

// ============================================================
// Oil tank (7 partes)
// ============================================================
function buildOilTank(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'oil-tank';

    // 1. Bund wall
    const p1 = tagPart(new THREE.Group(), { id: 'bund_wall', explode: [0, 0, 0] });
    p1.add(box(40, 3, 40, mat.concrete, 0, 1.5, 0));
    root.add(p1);

    // 2. Stored crude (cilindro sólido interno)
    const p2 = tagPart(new THREE.Group(), { id: 'stored_crude', explode: [0, 0, 0] });
    p2.add(cyl(15.6, 15.6, 20, mat.oil_dark, 40, 0, 11, 0));
    root.add(p2);

    // 3. Heating coil
    const p3 = tagPart(new THREE.Group(), { id: 'heating_coil', explode: [0, 0, 0] });
    p3.add(torus(10, 0.6, mat.red, 0, 3, 0));
    root.add(p3);

    // 4. Shell (envolvente 30 m, DoubleSide para ver interior)
    const p4 = tagPart(new THREE.Group(), { id: 'shell', explode: [0, 30, 0] });
    p4.add(cyl(16, 16, 30, shellMat, 40, 0, 15, 0));
    // Aro superior
    const rim = torus(16.2, 0.4, mat.steel2, 0, 30, 0);
    p4.add(rim);
    root.add(p4);

    // 5. Fixed roof (cono)
    const p5 = tagPart(new THREE.Group(), { id: 'fixed_roof', explode: [0, 52, 0] });
    const roof = meshWithEdges(new THREE.ConeGeometry(16.5, 5, 40), mat.tank);
    roof.position.set(0, 32.5, 0);
    p5.add(roof);
    root.add(p5);

    // 6. Stair and platform
    const p6 = tagPart(new THREE.Group(), { id: 'stair_and_platform', explode: [22, 0, 0] });
    p6.add(box(1, 30, 3, mat.steel2, 16.6, 15, 0));
    // Barandal superior
    p6.add(box(1, 1, 5, mat.steel2, 16.6, 30, 0));
    root.add(p6);

    // 7. Radar level gauge
    const p7 = tagPart(new THREE.Group(), { id: 'radar_level_gauge', explode: [0, 0, 22] });
    p7.add(box(1.2, 26, 1.2, mat.dark, 11.5, 15, 11.5));
    p7.add(box(2.5, 1, 2.5, mat.steel2, 11.5, 28, 11.5));
    root.add(p7);

    return root;
}

// ============================================================
// Water tank (3 partes)
// ============================================================
function buildWaterTank(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'water-tank';

    // 1. Water body
    const p1 = tagPart(new THREE.Group(), { id: 'water_body', explode: [0, 0, 0] });
    p1.add(cyl(11.6, 11.6, 16, mat.water, 32, 0, 8, 0));
    root.add(p1);

    // 2. Shell
    const p2 = tagPart(new THREE.Group(), { id: 'shell', explode: [0, 26, 0] });
    p2.add(cyl(12, 12, 22, waterShellMat, 32, 0, 11, 0));
    root.add(p2);

    // 3. Roof
    const p3 = tagPart(new THREE.Group(), { id: 'roof', explode: [0, 42, 0] });
    const roof = meshWithEdges(new THREE.ConeGeometry(12.5, 4, 32), mat.tank_water);
    roof.position.set(0, 24, 0);
    p3.add(roof);
    root.add(p3);

    return root;
}

// ============================================================
// Flare (5 partes)
// ============================================================
function buildFlare(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'flare';

    // 1. Stack
    const p1 = tagPart(new THREE.Group(), { id: 'stack', explode: [0, 0, 0] });
    p1.add(cyl(2.6, 3.6, 110, mat.steel, 16, 0, 55, 0));
    root.add(p1);

    // 2. Flare tip
    const p2 = tagPart(new THREE.Group(), { id: 'flare_tip', explode: [0, 26, 0] });
    p2.add(cyl(4, 3, 6, mat.dark, 16, 0, 113, 0));
    root.add(p2);

    // 3. Pilot and igniter
    const p3 = tagPart(new THREE.Group(), { id: 'pilot_and_igniter', explode: [10, 20, 0] });
    p3.add(cyl(0.6, 0.6, 14, mat.red, 8, 4, 106, 0));
    root.add(p3);

    // 4. Guy wires (3 cables desde y=90 a ground r=50)
    const p4 = tagPart(new THREE.Group(), { id: 'guy_wires', explode: [0, 0, 0] });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x555555 });
    for (let i = 0; i < 3; i++) {
        const t = i * 2 * Math.PI / 3;
        const wire = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 90, 0),
                new THREE.Vector3(Math.cos(t) * 50, 0.5, Math.sin(t) * 50),
            ]),
            wireMat,
        );
        p4.add(wire);
    }
    root.add(p4);

    // 5. Knockout drum (cilindro acostado lateral)
    const p5 = tagPart(new THREE.Group(), { id: 'knockout_drum', explode: [20, 0, 0] });
    const kod = cyl(7, 7, 16, mat.tank, 24, 24, 9, 0);
    kod.rotation.z = Math.PI / 2;
    p5.add(kod);
    root.add(p5);

    return root;
}

// ============================================================
// Control room (7 partes)
// ============================================================
function buildControlRoom(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'control-room';

    // 1. Building
    const p1 = tagPart(new THREE.Group(), { id: 'building', explode: [0, 0, 0] });
    const bldg = cyl(0.01, 0.01, 0.01, mat.concrete_building); // placeholder dummy
    bldg.visible = false;
    p1.add(bldg);
    // Building: caja hueca (4 paredes + piso) para ver el interior al explotar
    const floor = box(44, 1, 28, mat.concrete, 0, 0.5, 0);
    p1.add(floor);
    const wallFront = box(44, 17, 1, mat.concrete_building, 0, 9.5, 13.5);
    const wallBack  = box(44, 17, 1, mat.concrete_building, 0, 9.5, -13.5);
    const wallLeft  = box(1, 17, 28, mat.concrete_building, -21.5, 9.5, 0);
    const wallRight = box(1, 17, 28, mat.concrete_building, 21.5, 9.5, 0);
    p1.add(wallFront, wallBack, wallLeft, wallRight);
    // Ventana frontal (vidrio en pared delantera)
    p1.add(box(30, 6, 0.5, mat.glass, 0, 11, 14.1));
    root.add(p1);

    // 2. Server racks · edge AI (4 racks con LEDs)
    const p2 = tagPart(new THREE.Group(), { id: 'server_racks', explode: [0, 28, 0] });
    for (let i = 0; i < 4; i++) {
        p2.add(box(5, 12, 6, mat.dark, -14 + i * 7, 6, -8));
        // LEDs verdes
        for (let k = 0; k < 4; k++) {
            const led = new THREE.Mesh(
                new THREE.BoxGeometry(0.6, 0.6, 0.2),
                new THREE.MeshBasicMaterial({ color: 0x4cc38a }),
            );
            led.position.set(-15.5 + i * 7, 3 + k * 2.6, -4.9);
            p2.add(led);
        }
    }
    root.add(p2);

    // 3. Operator consoles (3 escritorios con pantallas SCADA)
    const p3 = tagPart(new THREE.Group(), { id: 'operator_consoles', explode: [0, 18, 12] });
    for (let i = 0; i < 3; i++) {
        p3.add(box(8, 3, 4, mat.steel2, -10 + i * 10, 2.5, 6));
        p3.add(box(7, 4, 0.4, new THREE.MeshBasicMaterial({ color: 0x1f6fbf }), -10 + i * 10, 6.5, 5));
    }
    root.add(p3);

    // 4. Roof
    const p4 = tagPart(new THREE.Group(), { id: 'roof', explode: [0, 46, 0] });
    p4.add(box(48, 2, 32, mat.steel2, 0, 19, 0));
    root.add(p4);

    // 5. Solar array (6 paneles inclinados sobre el techo)
    const p5 = tagPart(new THREE.Group(), { id: 'solar_array', explode: [0, 64, 0] });
    for (let i = 0; i < 6; i++) {
        const panel = meshWithEdges(new THREE.BoxGeometry(10, 0.6, 7), mat.solar, { edge: false });
        panel.rotation.x = -0.35;
        panel.position.set(-18 + (i % 3) * 13, 22, -8 + Math.floor(i / 3) * 10);
        p5.add(panel);
    }
    root.add(p5);

    // 6. Comms tower (4 patas + travesaños)
    const p6 = tagPart(new THREE.Group(), { id: 'comms_tower', explode: [26, 0, 0] });
    for (let i = 0; i < 4; i++) {
        const sx = -1 + 2 * (i % 2);
        const sz = -1 + 2 * Math.floor(i / 2);
        p6.add(box(0.8, 90, 0.8, mat.red, 30 + sx * 3, 45, -6 + sz * 3));
    }
    for (let yy = 10; yy < 90; yy += 10) {
        p6.add(box(7, 0.6, 7, mat.steel2, 30, yy, -6));
    }
    root.add(p6);

    // 7. Satellite dish
    const p7 = tagPart(new THREE.Group(), { id: 'satellite_dish', explode: [30, 14, 0] });
    const dish = meshWithEdges(
        new THREE.SphereGeometry(5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3),
        mat.steel,
    );
    dish.rotation.x = -Math.PI / 2.4;
    dish.position.set(30, 78, -1);
    p7.add(dish);
    root.add(p7);

    return root;
}

// ============================================================
// Compressor (5 partes)
// ============================================================
function buildCompressor(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'compressor';

    // 1. Skid
    const p1 = tagPart(new THREE.Group(), { id: 'skid', explode: [0, 0, 0] });
    p1.add(box(30, 2, 16, mat.steel2, 0, 1, 0));
    root.add(p1);

    // 2. Gas engine
    const p2 = tagPart(new THREE.Group(), { id: 'gas_engine', explode: [-6, 0, 12] });
    p2.add(box(10, 8, 8, mat.dark, -7, 6, 0));
    p2.add(cyl(1.2, 1.2, 6, mat.dark, 10, -7, 12, 0));
    root.add(p2);

    // 3. Compressor cylinders (2 horizontales en V)
    const p3 = tagPart(new THREE.Group(), { id: 'compressor_cylinders', explode: [8, 4, 12] });
    for (const s of [-1, 1]) {
        const cc = cyl(2.6, 2.6, 8, mat.steel, 16, 6, 6, s * 3);
        cc.rotation.z = Math.PI / 2;
        p3.add(cc);
    }
    root.add(p3);

    // 4. Enclosure (caja verde que cubre todo)
    const p4 = tagPart(new THREE.Group(), { id: 'enclosure', explode: [0, 30, 0] });
    p4.add(box(26, 14, 12, mat.green_enclosure, 0, 9, 0));
    root.add(p4);

    // 5. Exhaust stack
    const p5 = tagPart(new THREE.Group(), { id: 'exhaust_stack', explode: [0, 44, 0] });
    p5.add(cyl(1.6, 1.6, 14, mat.dark, 12, 8, 22, 0));
    root.add(p5);

    return root;
}

// ============================================================
// Dispatcher
// ============================================================
export class FacilityFactory {
    static build(key: string): THREE.Group | null {
        switch (key) {
            case 'manifold':     return buildManifold();
            case 'separator':    return buildSeparator();
            case 'oil_tank':     return buildOilTank();
            case 'water_tank':   return buildWaterTank();
            case 'flare':        return buildFlare();
            case 'control_room': return buildControlRoom();
            case 'compressor':   return buildCompressor();
            default:
                console.warn(`FacilityFactory: unknown key "${key}"`);
                return null;
        }
    }
}