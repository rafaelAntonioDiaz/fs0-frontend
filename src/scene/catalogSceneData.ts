import { CATALOG } from '../catalog/loader';
import { FACILITIES } from './fieldLayout';
import type { SceneData, SceneNode, NodeKind, PipelineEdge } from './types';

function kindFromFacilityKey(key: string): NodeKind {
    if (key.startsWith('oil_tank_')) return 'oil_tank';
    if (key === 'water_tank') return 'water_tank';
    if (key === 'manifold' || key === 'separator' || key === 'flare') return key as NodeKind;
    if (key === 'control_room') return 'control_room';
    if (key === 'compressor') return 'compressor';
    return 'manifold';
}

export function catalogToSceneData(): SceneData {
    const nodes: SceneNode[] = [];
    const pipelines: PipelineEdge[] = [];

    // Pozos del catálogo
    for (const w of CATALOG.wells.values()) {
        nodes.push({
            id: w.id,
            kind: 'well',
            name: w.name,
            x: w.position_rel.x,
            y: w.position_rel.y,
            z: 0,
            depth: Number(w.physical.depth_m ?? 2300),
            liftType: w.lift_type,
        });
    }

    // Facilidades (posiciones fijas del layout onshore)
    for (const [key, pos] of Object.entries(FACILITIES)) {
        nodes.push({
            id: key,
            kind: kindFromFacilityKey(key),
            name: key,
            x: pos.x,
            y: pos.y,
            z: 0,
        });
    }

    // Pipelines: cada productor → manifold
    for (const w of CATALOG.wells.values()) {
        if (w.lift_type === 'water_injector') continue;
        pipelines.push({
            id: `p_${w.id}_mf`,
            fromId: w.id,
            toId: 'manifold',
            phase: 'oil',
        });
    }

    // manifold → separator
    pipelines.push({ id: 'p_mf_sep', fromId: 'manifold', toId: 'separator', phase: 'mixed' });

    // separator → 3 oil tanks
    pipelines.push({ id: 'p_sep_ot1', fromId: 'separator', toId: 'oil_tank_1', phase: 'oil' });
    pipelines.push({ id: 'p_sep_ot2', fromId: 'separator', toId: 'oil_tank_2', phase: 'oil' });
    pipelines.push({ id: 'p_sep_ot3', fromId: 'separator', toId: 'oil_tank_3', phase: 'oil' });

    // separator → water tank
    pipelines.push({ id: 'p_sep_wt', fromId: 'separator', toId: 'water_tank', phase: 'water' });

    // separator → flare (gas)
    pipelines.push({ id: 'p_sep_fl', fromId: 'separator', toId: 'flare', phase: 'gas' });

    // water tank → injector
    pipelines.push({ id: 'p_wt_inj', fromId: 'water_tank', toId: 'chia', phase: 'water' });

    return { assetId: '00000000-0000-0000-0000-000000000002', nodes, pipelines };
}