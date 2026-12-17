import * as THREE from 'three';
import { CATALOG } from '../catalog/loader';
import { mat, meshWithEdges } from './materials';
import { wellboreCurveForWell } from './wellboreCurves';

export class WellboreLayer extends THREE.Group {
    constructor() {
        super();
        this.name = 'wellbores';

        for (const w of CATALOG.wells.values()) {
            const curve = wellboreCurveForWell(w);
            const isInjector = w.lift_type === 'water_injector';
            const tubeMat = isInjector ? mat.blue_pump : mat.metal_gray_dark;

            const tube = meshWithEdges(
                new THREE.TubeGeometry(curve, 60, 1.2, 8, false),
                tubeMat,
                { cast: false, recv: true, edge: true, angle: 40 },
            );
            this.add(tube);

            if (!isInjector) {
                const end = curve.getPoint(1);
                const perf = new THREE.Mesh(
                    new THREE.SphereGeometry(4, 16, 12),
                    new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.35, depthWrite: false }),
                );
                perf.position.copy(end);
                this.add(perf);
            }
        }
    }
}