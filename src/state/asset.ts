import type { AssetDto } from '../api/client';

const ASSET_KEY = 'fs0.asset';

export function setSelectedAsset(asset: AssetDto): void {
    sessionStorage.setItem(ASSET_KEY, JSON.stringify(asset));
}

export function getSelectedAsset(): AssetDto | null {
    const raw = sessionStorage.getItem(ASSET_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as AssetDto;
    } catch {
        return null;
    }
}

export function clearSelectedAsset(): void {
    sessionStorage.removeItem(ASSET_KEY);
}