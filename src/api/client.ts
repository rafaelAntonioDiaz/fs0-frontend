import { loadAuth } from '../auth/auth';

export class ApiError extends Error {
    status: number;
    body: unknown;

    constructor(status: number, body: unknown) {
        super(`API ${status}`);
        this.name = 'ApiError';
        this.status = status;
        this.body = body;
    }
}

async function request<T>(
    path: string,
    init: RequestInit = {},
    authenticated = true,
): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    if (authenticated) {
        const auth = loadAuth();
        if (!auth) throw new ApiError(401, { code: 'NO_TOKEN' });
        headers.set('Authorization', `Bearer ${auth.token}`);
    }

    const res = await fetch(path, { ...init, headers });

    if (!res.ok) {
        let body: unknown = null;
        try {
            body = await res.json();
        } catch {
            // body no es JSON
        }
        throw new ApiError(res.status, body);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
}

export interface LoginRequest {
    email: string;
    password: string;
    tenantId: string;
}

export interface LoginResponse {
    accessToken: string;
    tokenType: string;
    expiresIn: number;
}

export interface AssetDto {
    id: string;
    name: string;
    type: string;
    location: string;
    crs: string;
    unitSystemDisplay: 'field' | 'metric';
}

export interface FramePoint {
    ts: number;
    value: number;
}

export interface FrameSeries {
    wellId: string;
    wellName: string;
    metric: string;
    unit: string;
    points: FramePoint[];
}

export interface FrameNode {
    id: string;
    kind: 'well' | 'manifold' | 'separator' | 'oil_tank' | 'water_tank' | 'flare';
    name: string;
    x: number;
    y: number;
    z: number;
    depth?: number;
}

export interface FramePipeline {
    id: string;
    fromId: string;
    toId: string;
    phase: string;
}

export interface FrameGeometry {
    nodes: FrameNode[];
    pipelines: FramePipeline[];
}

export interface FrameResponse {
    assetId: string;
    from: string;
    to: string;
    format: string;
    layers: string[];
    geometry: FrameGeometry;
    series: FrameSeries[];
}

export const api = {
    async login(req: LoginRequest): Promise<LoginResponse> {
        return request<LoginResponse>(
            '/api/auth/login',
            { method: 'POST', body: JSON.stringify(req) },
            false,
        );
    },

    async getAssets(_tenantId: string): Promise<AssetDto[]> {        // Endpoint aún no implementado en backend (S4). Devuelve demo para S3.3-3.4.
        // En S4 se reemplaza por request<AssetDto[]>('/api/assets?tenant_id=...')
        return [
            {
                id: '00000000-0000-0000-0000-000000000002',
                name: 'ACTIVO-PILOTO-01',
                type: 'offshore',
                location: 'Costa afuera — Caribe colombiano',
                crs: 'EPSG:9377',
                unitSystemDisplay: 'field',
            },
        ];
    },

    async getFrames(assetId: string, from?: string, to?: string): Promise<FrameResponse> {
        const q = new URLSearchParams({ asset_id: assetId, format: 'json' });
        if (from) q.set('from', from);
        if (to) q.set('to', to);
        return request<FrameResponse>(`/api/visualization/frames?${q}`);
    },
};