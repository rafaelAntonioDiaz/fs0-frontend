export type NodeKind =
    | 'well'
    | 'manifold'
    | 'separator'
    | 'oil_tank'
    | 'water_tank'
    | 'flare'
    | 'control_room'
    | 'compressor';

export interface SceneNode {
    id: string;
    kind: NodeKind;
    name: string;
    x: number;
    y: number;
    z: number;
    depth?: number;
    liftType?: string;
}

export interface PipelineEdge {
    id: string;
    fromId: string;
    toId: string;
    phase: 'oil' | 'gas' | 'water' | 'mixed';
}

export interface SceneData {
    assetId: string;
    nodes: SceneNode[];
    pipelines: PipelineEdge[];
}