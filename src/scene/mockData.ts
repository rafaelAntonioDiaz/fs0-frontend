import type { SceneData, SceneNode, PipelineEdge } from './types';

export function getMockScene(assetId: string): SceneData {
    const nodes: SceneNode[] = [
        { id: 'well-1', kind: 'well', name: 'POZO-1', x: 100, y: 50, z: 0, depth: 2100 },
        { id: 'well-2', kind: 'well', name: 'POZO-2', x: 200, y: 100, z: 0, depth: 2200 },
        { id: 'well-3', kind: 'well', name: 'POZO-3', x: 300, y: 150, z: 0, depth: 2300 },
        { id: 'well-4', kind: 'well', name: 'POZO-4', x: 400, y: 200, z: 0, depth: 2400 },
        { id: 'well-5', kind: 'well', name: 'POZO-5', x: 500, y: 250, z: 0, depth: 2500 },
        { id: 'manifold', kind: 'manifold', name: 'Manifold', x: 300, y: 0, z: 0 },
        { id: 'separator', kind: 'separator', name: 'Separador', x: 300, y: -150, z: 0 },
        { id: 'oil-tank', kind: 'oil_tank', name: 'Tanque de Crudo', x: 150, y: -250, z: 0 },
        { id: 'water-tank', kind: 'water_tank', name: 'Tanque de Agua', x: 450, y: -250, z: 0 },
        { id: 'flare', kind: 'flare', name: 'Tea (Gas)', x: 300, y: -350, z: 0 },
    ];

    const pipelines: PipelineEdge[] = [
        { id: 'p1', fromId: 'well-1', toId: 'manifold', phase: 'oil' },
        { id: 'p2', fromId: 'well-2', toId: 'manifold', phase: 'oil' },
        { id: 'p3', fromId: 'well-3', toId: 'manifold', phase: 'oil' },
        { id: 'p4', fromId: 'well-4', toId: 'manifold', phase: 'oil' },
        { id: 'p5', fromId: 'well-5', toId: 'manifold', phase: 'oil' },
        { id: 'p6', fromId: 'manifold', toId: 'separator', phase: 'mixed' },
        { id: 'p7', fromId: 'separator', toId: 'oil-tank', phase: 'oil' },
        { id: 'p8', fromId: 'separator', toId: 'water-tank', phase: 'water' },
        { id: 'p9', fromId: 'separator', toId: 'flare', phase: 'gas' },
    ];

    return { assetId, nodes, pipelines };
}