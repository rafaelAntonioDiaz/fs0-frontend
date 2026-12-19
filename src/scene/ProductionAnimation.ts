import * as THREE from 'three';
import type { SceneData } from './types';
import { wellboreCurve, RESERVOIR_DEPTH_3D, BEAM_PUMP_ROD_OFFSET } from './wellboreCurves';
export type AnimationMode = 'surface' | 'subsurface' | 'both';
export type ColorMode = 'by-phase' | 'total';


const PARTICLES_PER_PIPE = 20;
const SCALE = 1;
const PIPE_Y = 1.5;

const PHASE_COLORS = {
    oil:   new THREE.Color(0x22c55e),
    gas:   new THREE.Color(0xef4444),
    water: new THREE.Color(0x3b82f6),
    mixed: new THREE.Color(0x4a9eff),
    total: new THREE.Color(0x4a9eff),
};

interface PipeParticles {
    edge: { id: string; fromId: string; toId: string; phase: string };
    start: THREE.Vector3;
    end: THREE.Vector3;
    tOffsets: Float32Array;
    brightness: number;
    subsurface: boolean;
    curve?: THREE.CatmullRomCurve3;
    isInjector?: boolean;
}

export class ProductionAnimation extends THREE.Group {
    private points: THREE.Points;
    private geometry: THREE.BufferGeometry;
    private positions: Float32Array;
    private colors: Float32Array;
    private pipes: PipeParticles[] = [];
    private totalParticles: number;

    private speed = 1.0;
    private mode: AnimationMode = 'both';
    private colorMode: ColorMode = 'by-phase';

    constructor(data: SceneData,
                rates?: Map<string, { oil: number; gas: number; water: number }>) {
        super();
        this.name = 'production-animation';

        const byId = new Map(data.nodes.map((n) => [n.id, n]));
        const maxRate = rates
            ? Math.max(1, ...Array.from(rates.values()).map((r) => r.oil + r.gas + r.water))
            : 1;

        // 1. Pipes de superficie (pipelines)
        for (const p of data.pipelines) {
            const from = byId.get(p.fromId);
            const to = byId.get(p.toId);
            if (!from || !to) continue;

            const start = new THREE.Vector3(from.x * SCALE, PIPE_Y, from.y * SCALE);
            const end = new THREE.Vector3(to.x * SCALE, PIPE_Y, to.y * SCALE);
            const brightness = this.computeBrightness(from.id, rates, maxRate);

            this.pipes.push({
                edge: p, start, end,
                tOffsets: this.initialOffsets(),
                brightness,
                subsurface: false,
            });
        }

        // 2. Pipes de subsuelo (wellbore: fondo → wellhead) — siguen la curva real
        const manifold = data.nodes.find((n) => n.kind === 'manifold');
        const drainX = manifold ? manifold.x : 300;
        const drainY = manifold ? manifold.y : 0;

        for (const n of data.nodes) {
            if (n.kind !== 'well') continue;

            const offsetX = n.liftType === 'beam_pump' ? BEAM_PUMP_ROD_OFFSET : 0;
            const curve = wellboreCurve(n.x + offsetX, n.y, RESERVOIR_DEPTH_3D, drainX, drainY);

            const bottom = curve.getPoint(1);
            const top    = curve.getPoint(0);

            this.pipes.push({
                edge: { id: `${n.id}-bore`, fromId: n.id, toId: n.id, phase: 'oil' },
                start: bottom,
                end: top,
                curve,
                isInjector: n.liftType === 'water_injector',
                tOffsets: this.initialOffsets(),
                brightness: this.computeBrightness(n.id, rates, maxRate),
                subsurface: true,
            });
        }

        this.totalParticles = this.pipes.length * PARTICLES_PER_PIPE;
        this.positions = new Float32Array(this.totalParticles * 3);
        this.colors = new Float32Array(this.totalParticles * 3);

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

        const material = new THREE.PointsMaterial({
            size: 5, sizeAttenuation: true, vertexColors: true,
            transparent: true, opacity: 0.9, depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        this.points = new THREE.Points(this.geometry, material);
        this.add(this.points);

        this.rebuildParticles();
    }

    setSpeed(s: number): void { this.speed = Math.max(0, s); }
    setMode(m: AnimationMode): void { this.mode = m; }
    setColorMode(m: ColorMode): void { this.colorMode = m; this.rebuildParticles(); }

    update(dtSeconds: number): void {
        if (this.pipes.length === 0) return;
        const step = dtSeconds * 0.15 * this.speed;

        let idx = 0;
        for (const pipe of this.pipes) {
            const visible =
                this.mode === 'both' ||
                (this.mode === 'surface' && !pipe.subsurface) ||
                (this.mode === 'subsurface' && pipe.subsurface);

            if (!visible) {
                for (let i = 0; i < PARTICLES_PER_PIPE; i++) {
                    this.positions[idx * 3 + 1] = -9999;
                    idx++;
                }
                continue;
            }

            for (let i = 0; i < PARTICLES_PER_PIPE; i++) {
                pipe.tOffsets[i] += step;
                if (pipe.tOffsets[i] >= 1) pipe.tOffsets[i] -= 1;
                const t = pipe.tOffsets[i];

                if (pipe.curve) {
                    const curveT = pipe.isInjector ? t : (1 - t);
                    const p = pipe.curve.getPoint(curveT);
                    const tangent = pipe.curve.getTangent(curveT).normalize();

                    // Base perpendicular al tangent
                    const up = new THREE.Vector3(0, 1, 0);
                    let perp = new THREE.Vector3().crossVectors(tangent, up);
                    if (perp.lengthSq() < 0.01) perp.set(1, 0, 0);
                    perp.normalize();
                    const perp2 = new THREE.Vector3().crossVectors(tangent, perp).normalize();

                    // Distribución helicoidal alrededor del tubo (radio 1.8 > radio tubo 1.2)
                    const angle = i * 2.4;
                    const R = 1.8;
                    const offset = perp.clone().multiplyScalar(Math.cos(angle) * R)
                        .add(perp2.clone().multiplyScalar(Math.sin(angle) * R));

                    this.positions[idx * 3 + 0] = p.x + offset.x;
                    this.positions[idx * 3 + 1] = p.y + offset.y;
                    this.positions[idx * 3 + 2] = p.z + offset.z;
                } else {
                    // Fallback lineal (no debería usarse)
                    this.positions[idx * 3 + 0] = pipe.start.x + (pipe.end.x - pipe.start.x) * t;
                    this.positions[idx * 3 + 1] = pipe.start.y + (pipe.end.y - pipe.start.y) * t;
                    this.positions[idx * 3 + 2] = pipe.start.z + (pipe.end.z - pipe.start.z) * t;
                }
                idx++;
            }
        }
        this.geometry.attributes.position.needsUpdate = true;
    }

    private rebuildParticles(): void {
        let idx = 0;
        for (const pipe of this.pipes) {
            const phase = pipe.edge.phase as keyof typeof PHASE_COLORS;
            const baseColor = this.colorMode === 'total'
                ? PHASE_COLORS.total
                : (PHASE_COLORS[phase] ?? PHASE_COLORS.oil);
            const c = baseColor.clone().multiplyScalar(pipe.brightness);
            for (let i = 0; i < PARTICLES_PER_PIPE; i++) {
                this.colors[idx * 3 + 0] = c.r;
                this.colors[idx * 3 + 1] = c.g;
                this.colors[idx * 3 + 2] = c.b;
                idx++;
            }
        }
        this.geometry.attributes.color.needsUpdate = true;
    }

    private initialOffsets(): Float32Array {
        const a = new Float32Array(PARTICLES_PER_PIPE);
        for (let i = 0; i < PARTICLES_PER_PIPE; i++) a[i] = i / PARTICLES_PER_PIPE;
        return a;
    }

    private computeBrightness(
        wellId: string,
        rates: Map<string, { oil: number; gas: number; water: number }> | undefined,
        maxRate: number,
    ): number {
        const r = rates?.get(wellId);
        const sum = r ? r.oil + r.gas + r.water : 1;
        return 0.4 + (Math.log10(1 + (sum / maxRate) * 9) / 1) * 0.6;
    }

    dispose(): void {
        this.geometry.dispose();
        (this.points.material as THREE.Material).dispose();
    }
}