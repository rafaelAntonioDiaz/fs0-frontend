import { test, expect } from '@playwright/test';
import { login } from './helpers';

const ASSET = '00000000-0000-0000-0000-000000000002';
const FROM = '2024-01-01T00:00:00Z';
const TO = '2024-01-31T23:59:59Z';

test.describe('RNF-40 / CA-FS-G04 — equivalencia JSON ↔ Arrow', () => {
    test('ambas variantes producen el mismo modelo en cliente', async ({ page }) => {
        test.setTimeout(30_000);
        await login(page);

        const result = await page.evaluate(
            async ({ asset, from, to }) => {
                const token = sessionStorage.getItem('fs0.jwt');
                if (!token) return { error: 'no-token' };

                const url = `/api/visualization/frames?asset_id=${asset}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

                // --- JSON ---
                const jsonResp = await fetch(url, {
                    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
                });
                if (!jsonResp.ok) return { error: `json ${jsonResp.status}` };
                const json = await jsonResp.json();

                // --- Arrow ---
                const arrowResp = await fetch(url, {
                    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.apache.arrow.stream' },
                });
                if (!arrowResp.ok) return { error: `arrow ${arrowResp.status}` };

                const geomB64 = arrowResp.headers.get('X-FS0-Geometry') ?? '';
                const metaB64 = arrowResp.headers.get('X-FS0-Metadata') ?? '';
                if (!geomB64 || !metaB64) return { error: 'missing-headers' };

                const geometry = JSON.parse(atob(geomB64));
                const meta = JSON.parse(atob(metaB64));
                const arrowBuf = await arrowResp.arrayBuffer();

                // Decode Arrow usando el hook expuesto por la app (lazy, mismo decoder que producción)
                if (typeof (window as any).__fs0_decodeArrow !== 'function') {
                    return { error: 'no-decode-hook' };
                }
                const arrowSeries = await (window as any).__fs0_decodeArrow(arrowBuf);

                // Normalize for comparison
                const normalize = (arr: any[]) =>
                    arr
                        .map((s) => ({
                            wellId: s.wellId,
                            wellName: s.wellName,
                            metric: s.metric,
                            unit: s.unit,
                            points: s.points.map((p: any) => ({
                                ts: p.ts,
                                value: Math.round(p.value * 1e6) / 1e6,
                            })),
                        }))
                        .sort((a,
                               b) =>
                            `${a.wellId}|${a.metric}`.localeCompare(`${b.wellId}|${b.metric}`));

                const jsonNorm = normalize(json.series);
                const arrowNorm = normalize(arrowSeries);

                return {
                    jsonCount: jsonNorm.length,
                    arrowCount: arrowNorm.length,
                    seriesEqual: JSON.stringify(jsonNorm) === JSON.stringify(arrowNorm),
                    geomWellsJson: json.geometry?.nodes?.filter((n: any) => n.kind === 'well').length ?? 0,
                    geomWellsArrow: geometry.nodes?.filter((n: any) => n.kind === 'well').length ?? 0,
                    geomPipesJson: json.geometry?.pipelines?.length ?? 0,
                    geomPipesArrow: geometry.pipelines?.length ?? 0,
                    metaFormat: meta.format,
                    metaAsset: meta.assetId === asset,
                };
            },
            { asset: ASSET, from: FROM, to: TO },
        );

        // Si algo falló en el evaluate
        expect(result.error).toBeUndefined();

        // Series equivalentes
        expect(result.seriesEqual).toBe(true);
        expect(result.jsonCount).toBeGreaterThan(0);
        expect(result.arrowCount).toBe(result.jsonCount);

        // Geometría equivalente
        expect(result.geomWellsJson).toBeGreaterThan(0);
        expect(result.geomWellsJson).toBe(result.geomWellsArrow);
        expect(result.geomPipesJson).toBe(result.geomPipesArrow);

        // Metadata sanity
        expect(result.metaFormat).toBe('arrow');
        expect(result.metaAsset).toBe(true);
    });
});