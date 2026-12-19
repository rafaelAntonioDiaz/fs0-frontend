import * as THREE from 'three';
import { getAllAssets, type RegisteredAsset } from './assetRegistry';

const SPRING_K = 80;
const SPRING_D = 12;

const hiMat = new THREE.MeshStandardMaterial({
    color: 0x6e56cf,
    emissive: 0x6e56cf,
    emissiveIntensity: 0.35,
    roughness: 0.55,
});

interface ExplodeState { exploded: boolean; x: number; v: number; }

interface PartRef { asset: RegisteredAsset; partId: string; }

export class ExplodeController {
    private states = new WeakMap<RegisteredAsset, ExplodeState>();
    private hoverRef: PartRef | null = null;
    private pinRef: PartRef | null = null;

    setExploded(asset: RegisteredAsset, on: boolean): void {
        const s = this.getState(asset);
        s.exploded = on;
        if (!on) {
            // Al cerrar, limpiar highlight
            this.hoverPart(asset, null);
            this.pinPart(asset, null);
        }
    }

    isExploded(asset: RegisteredAsset): boolean {
        return this.getState(asset).exploded;
    }

    explodeX(asset: RegisteredAsset): number {
        return this.getState(asset).x;
    }

    hoverPart(asset: RegisteredAsset, partId: string | null): void {
        if (this.hoverRef) this.applyHi(this.hoverRef, false);
        if (partId) {
            this.hoverRef = { asset, partId };
            this.applyHi(this.hoverRef, true);
        } else {
            this.hoverRef = null;
        }
        if (this.pinRef) this.applyHi(this.pinRef, true);
    }

    pinPart(asset: RegisteredAsset, partId: string | null): void {
        if (this.pinRef) this.applyHi(this.pinRef, false);
        if (partId) {
            this.pinRef = { asset, partId };
            this.applyHi(this.pinRef, true);
        } else {
            this.pinRef = null;
        }
        if (this.hoverRef) this.applyHi(this.hoverRef, true);
    }

    getPinned(): PartRef | null { return this.pinRef; }
    getHovered(): PartRef | null { return this.hoverRef; }

    private applyHi(ref: PartRef, on: boolean): void {
        const part = ref.asset.parts.find((p) => p.id === ref.partId);
        if (!part) return;
        part.group.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
                if (on) {
                    if (!obj.userData.origMat) {
                        obj.userData.origMat = obj.material;
                        obj.material = hiMat;
                    }
                } else if (obj.userData.origMat) {
                    obj.material = obj.userData.origMat;
                    delete obj.userData.origMat;
                }
            }
        });
    }

    private getState(asset: RegisteredAsset): ExplodeState {
        let s = this.states.get(asset);
        if (!s) { s = { exploded: false, x: 0, v: 0 }; this.states.set(asset, s); }
        return s;
    }

    update(dt: number): void {
        for (const asset of getAllAssets().values()) {
            const s = this.states.get(asset);
            if (!s) continue;

            const target = s.exploded ? 1 : 0;
            if (Math.abs(s.x - target) < 0.001 && Math.abs(s.v) < 0.001) {
                s.x = target;
                s.v = 0;
            } else {
                const a = SPRING_K * (target - s.x) - SPRING_D * s.v;
                s.v += a * dt;
                s.x += s.v * dt;
            }

            const spread = asset.kind === 'well' ? 1.9 : 1.4;            for (const part of asset.parts) {
                part.group.position.copy(part.basePosition)
                    .addScaledVector(part.explode_dir, s.x * spread);
            }
        }
    }
}