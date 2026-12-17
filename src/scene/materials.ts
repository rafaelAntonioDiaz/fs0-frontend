import * as THREE from 'three';

// Tokens CSS GPL (de main.css)
export const PALETTE = {
    navy1: 0x0d1b2a,
    navy2: 0x1b263b,
    navy3: 0x415a77,
    gold:  0xe9c46a,
    goldLight: 0xffd966,
    orange: 0xf4a261,
    teal: 0x16a085,
    tealSoft: 0xe8f8f5,
    bg: 0xf0f0f0,
    text: 0x111111,
    danger: 0xc8442a,
} as const;

// Materiales PBR del reference, mapeados a la paleta GPL
const M = (c: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.05, ...o });

export const mat = {
    steel:       M(0xeceae4, { roughness: 0.55, metalness: 0.15 }),
    steel2:      M(0xd7d5ce, { roughness: 0.60, metalness: 0.20 }),
    dark:        M(0x55575d, { roughness: 0.50, metalness: 0.40 }),
    yellow:      M(PALETTE.gold,      { roughness: 0.60 }),   // antes e8b423; ahora dorado GPL
    red:         M(PALETTE.danger,    { roughness: 0.60 }),
    concrete:    M(0xdedcd4, { roughness: 0.95 }),
    concrete_building: M(0xeceae4, { roughness: 0.90, side: THREE.DoubleSide }),
    pipe:        M(0xe6e3dc, { roughness: 0.50, metalness: 0.20 }),
    tank:        M(0xf4f2ec, { roughness: 0.70 }),
    tank_water:  M(0xd8e6f0, { roughness: 0.70, side: THREE.DoubleSide }),
    glass:       M(0x8fb4c8, { roughness: 0.20, metalness: 0.10, transparent: true, opacity: 0.75 }),
    solar:       M(0x253a5e, { roughness: 0.30, metalness: 0.40 }),
    metal_gray:       M(0x8d9097, { metalness: 0.45, roughness: 0.40 }),
    metal_gray_light: M(0xb4b6bc, { metalness: 0.45, roughness: 0.40 }),
    metal_gray_dark:  M(0x55575d, { metalness: 0.45, roughness: 0.40 }),
    accent_teal: M(PALETTE.teal, { roughness: 0.5, emissive: PALETTE.teal, emissiveIntensity: 0.25 }),
    cable_black: M(0x222326, { roughness: 0.90 }),
    water:       M(0x2f7fd0, { roughness: 0.30, transparent: true, opacity: 0.78 }),
    oil:         M(PALETTE.orange, { roughness: 0.40, transparent: true, opacity: 0.75 }),
    oil_dark:    M(0x6b3a10, { roughness: 0.40 }),
    gas:         M(PALETTE.gold, { roughness: 0.40 }),
    blue_pump:   M(0x2f7fd0, { roughness: 0.50 }),
    green_enclosure: M(0x6d8f6a, { roughness: 0.70 }),
    hi:          M(0x6e56cf, { roughness: 0.50, emissive: 0x6e56cf, emissiveIntensity: 0.35 }),
} as const;

// Borde técnico (línea semitransparente en aristas)
export const edgeMat = new THREE.LineBasicMaterial({
    color: PALETTE.navy3,
    transparent: true,
    opacity: 0.55,
});

// Helper: envuelve una geometría en Mesh con bordes técnicos opcionales
export function meshWithEdges(
    geo: THREE.BufferGeometry,
    material: THREE.Material,
    opts: { cast?: boolean; recv?: boolean; edge?: boolean; angle?: number } = {},
): THREE.Mesh {
    const { cast = true, recv = true, edge = true, angle = 30 } = opts;
    const m = new THREE.Mesh(geo, material);
    m.castShadow = cast;
    m.receiveShadow = recv;
    if (edge) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, angle), edgeMat);
        m.add(edges);
    }
    return m;
}

// Actualiza edgeMat y color de fondo según tema (dark/light)
export function applyThemePalette(scene: THREE.Scene, dark: boolean): void {
    scene.background = new THREE.Color(dark ? PALETTE.navy1 : PALETTE.bg);
    edgeMat.color.set(dark ? 0x50535c : PALETTE.navy3);
}
