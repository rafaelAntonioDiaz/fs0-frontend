import type {SceneData, SceneNode} from './types';
import type { FrameGeometry } from '../api/client';

export function fromFrameGeometry(geom: FrameGeometry, assetId: string): SceneData {
    return {
        assetId,
        nodes: geom.nodes.map((n) => ({
            id: n.id, kind: n.kind as SceneNode['kind'],
            name: n.name, x: n.x, y: n.y, z: n.z,
            depth: n.depth,
        })),
        pipelines: geom.pipelines.map((p) => ({
            id: p.id, fromId: p.fromId, toId: p.toId,
            phase: (p.phase ?? 'mixed') as SceneData['pipelines'][number]['phase'],
        })),
    };
}