import * as THREE from 'three';
import type { SceneData, SceneNode } from './types';

const SCALE = 0.1;
const SUBSURFACE_DEPTH_VISUAL = 80;   // profundidad visual uniforme (el depth real va en el panel)
const PIPE_RADIUS = 1.2;

export class WellboreLayer extends THREE.Group {
    constructor(data: SceneData) {
        super();
        this.name = 'wellbores';

        // Centro de drenaje: manifold si existe, si no el centro del asset
        const manifold = data.nodes.find((n) => n.kind === 'manifold');
        const drainX = manifold ? manifold.x : 300;
        const drainY = manifold ? manifold.y : 0;

        const wells = data.nodes.filter((n) => n.kind === 'well');
        for (const w of wells) {
            this.add(this.createWellbore(w, drainX, drainY));
        }
    }

    private createWellbore(well: SceneNode, drainX: number, drainY: number): THREE.Group {
        const group = new THREE.Group();
        group.name = `${well.id}-bore`;

        const x = well.x * SCALE;
        const z = well.y * SCALE;

        // Desplazamiento lateral del fondo hacia el drenaje (30% del camino)
        const dx = (drainX - well.x) * SCALE * 0.3;
        const dz = (drainY - well.y) * SCALE * 0.3;

        // Trayectoria típica: wellhead → vertical → kick-off → fondo
        const points = [
            new THREE.Vector3(x, 0, z),
            new THREE.Vector3(x, -25, z),
            new THREE.Vector3(x + dx * 0.5, -55, z + dz * 0.5),
            new THREE.Vector3(x + dx, -SUBSURFACE_DEPTH_VISUAL, z + dz),
        ];

        const curve = new THREE.CatmullRomCurve3(points);
        const geo = new THREE.TubeGeometry(curve, 40, PIPE_RADIUS, 8, false);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xb8c0c8,
            metalness: 0.3,
            roughness: 0.85,
        });
        const tube = new THREE.Mesh(geo, mat);
        group.add(tube);

        // Wellhead: bloque gris sobre el grid
        const headGeo = new THREE.BoxGeometry(4, 3, 4);
        const headMat = new THREE.MeshStandardMaterial({
            color: 0x8b98a5, metalness: 0.7, roughness: 0.35,
        });
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.set(x, 1.5, z);
        group.add(head);

        // Brida inferior del wellhead (pequeña base)
        const flangeGeo = new THREE.CylinderGeometry(2.5, 2.5, 0.6, 12);
        const flangeMat = new THREE.MeshStandardMaterial({
            color: 0x64748b, metalness: 0.6, roughness: 0.4,
        });
        const flange = new THREE.Mesh(flangeGeo, flangeMat);
        flange.position.set(x, 0.3, z);
        group.add(flange);

        return group;
    }
}