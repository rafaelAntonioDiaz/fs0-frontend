import * as THREE from 'three';

export interface PartMeta {
    id: string;
    name: string;
    description: string;
    group: THREE.Group;
    explode_dir: THREE.Vector3;
    downhole: boolean;
    basePosition: THREE.Vector3;
}

export interface RegisteredAsset {
    key: string;
    kind: 'well' | 'facility';
    root: THREE.Group;
    parts: PartMeta[];
}

const assetByObject = new WeakMap<THREE.Object3D, RegisteredAsset>();
const allAssets = new Map<string, RegisteredAsset>();

export function registerAsset(
    root: THREE.Group,
    key: string,
    kind: 'well' | 'facility',
    yamlParts: { id: string; name: string; description: string }[],
): RegisteredAsset {
    const yamlById = new Map(yamlParts.map((p) => [p.id, p]));
    const parts: PartMeta[] = [];

    root.traverse((obj) => {
        if (obj instanceof THREE.Group && obj.userData.partId) {
            const id = obj.userData.partId as string;
            const yaml = yamlById.get(id);
            if (!yaml) {
                console.warn(`[assetRegistry] part "${id}" not found in YAML for "${key}"`);
                return;
            }
            const dir = obj.userData.explode_dir as [number, number, number] | undefined;
            if (!dir) {
                console.warn(`[assetRegistry] part "${id}" missing explode_dir`);
                return;
            }
            parts.push({
                id,
                name: yaml.name,
                description: yaml.description,
                group: obj,
                explode_dir: new THREE.Vector3(dir[0], dir[1], dir[2]),
                downhole: !!obj.userData.downhole,
                basePosition: obj.position.clone(),
            });
        }
    });

    const asset: RegisteredAsset = { key, kind, root, parts };
    assetByObject.set(root, asset);
    allAssets.set(key, asset);
    return asset;
}

export function findAsset(obj: THREE.Object3D): RegisteredAsset | undefined {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
        const found = assetByObject.get(cur);
        if (found) return found;
        cur = cur.parent;
    }
    return undefined;
}

export function findPartGroup(obj: THREE.Object3D): THREE.Group | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
        if (cur instanceof THREE.Group && cur.userData.partId) return cur;
        cur = cur.parent;
    }
    return null;
}

export function getAllAssets(): ReadonlyMap<string, RegisteredAsset> {
    return allAssets;
}

export function clearAssets(): void {
    allAssets.clear();
}