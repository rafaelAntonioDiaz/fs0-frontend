import * as THREE from 'three';
import { FIELD, FACILITIES } from './fieldLayout';
import type { WellConfig } from '../catalog/types';

export const RESERVOIR_DEPTH_3D = Math.abs(FIELD.RESERVOIR_MID_Y); // 112
export const BEAM_PUMP_ROD_OFFSET = 26;

export function wellboreCurve(
    x: number, y: number, depth: number,
    drainX: number, drainY: number,
): THREE.CatmullRomCurve3 {
    const dx = (drainX - x) * 0.30;
    const dz = (drainY - y) * 0.30;
    return new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0, y),
        new THREE.Vector3(x, -depth * 0.40, y),
        new THREE.Vector3(x + dx * 0.5, -depth * 0.75, y + dz * 0.5),
        new THREE.Vector3(x + dx, -depth, y + dz),
    ]);
}

export function wellboreCurveForWell(well: WellConfig): THREE.CatmullRomCurve3 {
    const offsetX = well.lift_type === 'beam_pump' ? BEAM_PUMP_ROD_OFFSET : 0;
    return wellboreCurve(
        well.position_rel.x + offsetX, well.position_rel.y,
        RESERVOIR_DEPTH_3D,
        FACILITIES.manifold.x, FACILITIES.manifold.y,
    );
}

/** Devuelve t ∈ [0,1] tal que curve.getPoint(t).y ≈ y (búsqueda binaria) */
export function tAtDepth(curve: THREE.CatmullRomCurve3, y: number): number {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (curve.getPoint(mid).y > y) lo = mid;
        else hi = mid;
    }
    return (lo + hi) / 2;
}

/**
 * Posición + cuaternión para alinear un cilindro (eje +Y local) con la curva
 * en el depth y dado. El eje Y local se alinea con -tangent (hacia "arriba"
 * del pozo).
 */
export function poseAtDepth(
    curve: THREE.CatmullRomCurve3, y: number,
): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
    const t = tAtDepth(curve, y);
    const position = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, tangent.clone().negate());
    return { position, quaternion };
}