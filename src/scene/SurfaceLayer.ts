import * as THREE from 'three';
import type { SceneData, NodeKind, SceneNode } from './types';

const SCALE = 0.1;
const PIPE_Y = 1.5;   // altura de las flowlines (superficie)

export class SurfaceLayer extends THREE.Group {
  constructor(data: SceneData) {
    super();
    this.name = 'surface';
    this.buildFloor();
    this.buildNodes(data);
    this.buildPipelines(data);
  }

  private buildFloor(): void {
    const grid = new THREE.GridHelper(200, 40, 0x2a3441, 0x1a222c);
    this.add(grid);
  }

  private buildNodes(data: SceneData): void {
    for (const n of data.nodes) {
      const mesh = this.createNodeMesh(n);
      mesh.position.set(n.x * SCALE, this.baseY(n.kind), n.y * SCALE);
      mesh.name = n.id;
      this.add(mesh);
    }
  }

  private baseY(kind: NodeKind): number {
    switch (kind) {
      case 'well':       return 1.5;   // wellhead bajo, sobre grid
      case 'manifold':   return 0.5;
      case 'separator':  return 2.0;   // cilindro acostado
      case 'oil_tank':
      case 'water_tank': return 4.0;   // tanque vertical, mitad sobre grid
      case 'flare':      return 10.0;  // tea alta
    }
  }

  private createNodeMesh(n: SceneNode): THREE.Mesh {
    switch (n.kind) {
      case 'well': {
        const geo = new THREE.CylinderGeometry(3, 3, 3, 12);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xb8c0c8,   // plateado/gris claro, contraste con el grid oscuro
          metalness: 0.7,
          roughness: 0.4,
        });
        return new THREE.Mesh(geo, mat);
      }
      case 'manifold': {
        const geo = new THREE.BoxGeometry(8, 1, 8);
        const mat = new THREE.MeshStandardMaterial({ color: 0x8b98a5, metalness: 0.5, roughness: 0.5 });
        return new THREE.Mesh(geo, mat);
      }
      case 'separator': {
        const geo = new THREE.CylinderGeometry(4, 4, 12, 16);
        const mat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.5 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.z = Math.PI / 2;
        return mesh;
      }
      case 'oil_tank': {
        const geo = new THREE.CylinderGeometry(8, 8, 8, 24);
        const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, metalness: 0.3, roughness: 0.7 });
        return new THREE.Mesh(geo, mat);
      }
      case 'water_tank': {
        const geo = new THREE.CylinderGeometry(8, 8, 8, 24);
        const mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.3, roughness: 0.7 });
        return new THREE.Mesh(geo, mat);
      }
      case 'flare': {
        const geo = new THREE.CylinderGeometry(1.5, 1.5, 20, 12);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xef4444, metalness: 0.6, roughness: 0.4,
          emissive: 0x662222, emissiveIntensity: 0.6,
        });
        return new THREE.Mesh(geo, mat);
      }
    }
  }

  private buildPipelines(data: SceneData): void {
    const byId = new Map(data.nodes.map((n) => [n.id, n]));
    for (const p of data.pipelines) {
      const from = byId.get(p.fromId);
      const to = byId.get(p.toId);
      if (!from || !to) continue;

      const start = new THREE.Vector3(from.x * SCALE, PIPE_Y, from.y * SCALE);
      const end = new THREE.Vector3(to.x * SCALE, PIPE_Y, to.y * SCALE);
      const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const color =
          p.phase === 'oil' ? 0x22c55e :
              p.phase === 'water' ? 0x3b82f6 :
                  p.phase === 'gas' ? 0xef4444 :
                      0x4a9eff;
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 });
      const line = new THREE.Line(geo, mat);
      line.name = p.id;
      this.add(line);
    }
  }
}