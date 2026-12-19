import * as THREE from 'three';
import { FIELD, LAYERS, type LayerSpec } from './fieldLayout';
import { createReservoirMaterial, type ReservoirUniforms } from './ReservoirShader';
import { meshWithEdges } from './materials';
// Construye el bloque de tierra onshore con:
//  - 6 capas geológicas en L (cutaway: frente + lateral)
//  - reservorio con shader GLSL (uFront, uDrain, uInj, uP[5])
//  - modo x-ray (capas no-reservorio pasan a opacity 0.13)
//  - plinth + placa 3D "GEO PETRO LITIX · DOF VII"

export class EarthBlock extends THREE.Group {
    private xrayMats: THREE.MeshStandardMaterial[] = [];
    private reservoirUniforms: ReservoirUniforms;
    private xrayOpacity = 1.0;
    private targetXrayOpacity = 1.0;

    constructor() {
        super();
        this.name = 'earth-block';

        const { material: resMat, uniforms } = createReservoirMaterial();
        this.reservoirUniforms = uniforms;

        // Cada capa se construye como L: frente (z 0..EZ) + lateral (x 0..EX).
        // Esto abre una "ventana" de tierra en la esquina (+, +) que mira al
        // observador desde la vista field.
        for (const L of LAYERS) {
            this.buildLayer(L, resMat);
        }

        this.buildPlinth();
        this.buildPlate();
    }

    private buildLayer(L: LayerSpec, resMat: THREE.ShaderMaterial): void {
        const h = L.y0 - L.y1;
        const yc = (L.y0 + L.y1) / 2;
        const EX = FIELD.EX, EZ = FIELD.EZ;

        // L shape: frente (z pequeño) + lateral (x pequeño) para dejar cutaway
        // en la esquina +X, +Z.
        const parts: Array<[number, number, number, number]> = [
            [-EX,  EX, -EZ,  0],      // frente (toda X, z entre -EZ y 0)
            [-EX,   0,   0, EZ],      // lateral (x entre -EX y 0, toda Z)
        ];

        // Reservorio: material con shader
        const mat = L.isReservoir
            ? resMat
            : new THREE.MeshStandardMaterial({
                color: L.color,
                roughness: 0.9,
                metalness: 0.02,
                transparent: L.xray,
                opacity: 1.0,
            });

        if (L.xray && !L.isReservoir) {
            this.xrayMats.push(mat as THREE.MeshStandardMaterial);
        }

        for (const [x0, x1, z0, z1] of parts) {
            const geo = new THREE.BoxGeometry(x1 - x0, h, z1 - z0);
            const m = meshWithEdges(geo, mat, { cast: false, recv: L.id === 'soil', edge: true });
            m.position.set((x0 + x1) / 2, yc, (z0 + z1) / 2);
            this.add(m);
        }

        // La capa base es maciza (sin cutaway) para cerrar el bloque por abajo
        if (L.id === 'base') {
            const geo = new THREE.BoxGeometry(EX * 2, h, EZ * 2);
            const m = meshWithEdges(geo, mat, { cast: false, recv: false, edge: true });
            m.position.set(0, yc, 0);
            this.add(m);
        }
    }

    private buildPlinth(): void {
        const { EX, EZ, BASE_Y1, PLINTH_H } = FIELD;
        // Plinth de concreto bajo el bloque
        const geo = new THREE.BoxGeometry(EX * 2 + 40, PLINTH_H, EZ * 2 + 40);
        const m = meshWithEdges(geo, new THREE.MeshStandardMaterial({ color: 0xf6f5f0, roughness: 0.9 }),
            { cast: false, recv: true, edge: false });
        m.position.set(0, BASE_Y1 - PLINTH_H / 2, 0);
        this.add(m);

        // 4 "patas" (cylinders) ancladas en las esquinas
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
            const fg = new THREE.CylinderGeometry(10, 12, 10, 20);
            const fm = meshWithEdges(fg, new THREE.MeshStandardMaterial({ color: 0xd7d5ce, roughness: 0.8 }),
                { cast: false, recv: true, edge: true });
            fm.position.set(sx * (EX + 6), BASE_Y1 - PLINTH_H - 5, sz * (EZ + 6));
            this.add(fm);
        }
    }

    private buildPlate(): void {
        const { EX, EZ, BASE_Y1, PLINTH_H } = FIELD;
        // Placa con texto 3D en el frente derecho del plinth
        const plateGeo = new THREE.BoxGeometry(120, 1.2, 18);
        const plate = meshWithEdges(plateGeo,
            new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.9 }),
            { cast: false, recv: true, edge: true });
        plate.position.set(EX - 40, BASE_Y1 - PLINTH_H + 0.6, EZ + 12);
        this.add(plate);

        const label = makeTextSprite('GEO PETRO LITIX · DOF VII', 22, '#0d1b2a');
        label.position.set(EX - 40, BASE_Y1 - PLINTH_H + 2.2, EZ + 12);
        label.scale.set(100, 10, 1);
        this.add(label);
    }

    // -------------------- API pública --------------------

    /** Actualiza el frente de agua y el radio de drenaje según el año 0..15 */
    setYear(year: number): void {
        // Frente: 20 m/año × año = posición en metros
        this.reservoirUniforms.uFront.value = year * 20;
        // Drenaje: crece con la producción acumulada
        this.reservoirUniforms.uDrain.value = 18 + year * 7;
        this.reservoirUniforms.uTime.value = year;
    }

    /** Cambia entre vista sólida (light/dark) y x-ray (capas translúcidas) */
    setXray(on: boolean): void {
        this.targetXrayOpacity = on ? 0.13 : 1.0;
        this.reservoirUniforms.uXray.value = on ? 1 : 0;
    }

    /** Update por frame (interpola la opacidad del x-ray) */
    update(dt: number): void {
        if (Math.abs(this.xrayOpacity - this.targetXrayOpacity) < 0.001) return;
        this.xrayOpacity += (this.targetXrayOpacity - this.xrayOpacity) * Math.min(1, dt * 5);
        for (const m of this.xrayMats) {
            m.opacity = this.xrayOpacity;
            m.transparent = this.xrayOpacity < 0.999;
            m.depthWrite = this.xrayOpacity > 0.6;
        }
    }

    /** Aplica el tema (dark/light). El shader se adapta para mantener contraste */
    setTheme(dark: boolean): void {
        this.reservoirUniforms.uDark.value = dark ? 1 : 0;
    }
}

// -------- helpers --------

function makeTextSprite(text: string, size: number, color: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.font = `700 ${size * 2}px ui-monospace, Menlo, monospace`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
}
