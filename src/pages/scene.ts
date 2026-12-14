import { requireAuth } from '../auth/auth';
import { getSelectedAsset } from '../state/asset';
import { ChartPanel } from '../panel/ChartPanel';
import { StaleBanner } from '../panel/StaleBanner';
import { ApiError, api } from '../api/client';

const LIVE_POLL_INTERVAL_MS = 5000;

export async function renderScene(root: HTMLElement): Promise<void> {
    requireAuth();
    const asset = getSelectedAsset();
    if (!asset) {
        window.location.href = '/app';
        return;
    }

    root.innerHTML = `
    <main class="scene-page">
      <div id="stale-host"></div>
      <header class="scene-header">
        <div>
          <h1>${asset.name}</h1>
          <p class="muted">${asset.type} · ${asset.crs} · unidades: ${asset.unitSystemDisplay}</p>
        </div>
        <a href="/app" class="btn-secondary">← Volver a activos</a>
      </header>
      <section class="scene-content">
        <div class="scene-canvas" id="scene-canvas">
          <p class="loading">Cargando escena 3D…</p>
        </div>
        <aside class="side-panel" id="side-panel">
          <div class="anim-controls">
            <h3>Animación</h3>
            <label>
              Velocidad <span id="speed-val">1.0×</span>
              <input type="range" id="speed" min="0" max="5" step="0.1" value="1" />
            </label>
            <label>
              Modo
              <select id="anim-mode">
                  <option value="surface">Superficie</option>
                  <option value="subsurface">Subsuelo</option>
                  <option value="both" selected>Ambos</option>
              </select>
            </label>
            <label>
              Color
              <select id="color-mode">
                <option value="by-phase">Por fase</option>
                <option value="total">Tasa total</option>
              </select>
            </label>
          </div>
          <div id="chart-panel-host"></div>
        </aside>
      </section>
    </main>
  `;

    const banner = new StaleBanner(root.querySelector<HTMLElement>('#stale-host')!);
    const canvasHost = root.querySelector<HTMLElement>('#scene-canvas')!;
    const panelHost = root.querySelector<HTMLElement>('#chart-panel-host')!;

    const FROM = '2024-01-01T00:00:00Z';
    const TO = '2024-01-31T23:59:59Z';

    // Cargar geometría + tasas de producción reales
    let rates: Map<string, { oil: number; gas: number; water: number }> | undefined;
    try {
        const frames = await api.getFrames(asset.id, FROM, TO);
        const byWell = new Map<string, { oil: number; gas: number; water: number }>();
        for (const s of frames.series) {
            if (!byWell.has(s.wellId)) byWell.set(s.wellId, { oil: 0, gas: 0, water: 0 });
            const w = byWell.get(s.wellId)!;
            const avg = s.points.length > 0
                ? s.points.reduce((a, p) => a + p.value, 0) / s.points.length
                : 0;
            if (s.metric === 'oil_bbl') w.oil = avg;
            if (s.metric === 'gas_mscf') w.gas = avg;
            if (s.metric === 'water_bbl') w.water = avg;
        }
        if (byWell.size > 0) rates = byWell;
    } catch {
        // fallback sin rates → brillo uniforme
    }

    // Escena 3D
    let scene: {
        dispose: () => void;
        setAnimationSpeed: (s: number) => void;
        setAnimationMode: (m: 'surface' | 'subsurface' | 'both') => void;
        setColorMode: (m: 'by-phase' | 'total') => void;
    } | null = null;

    try {
        const { hasWebGL } = await import('../fallback/webgl');
        const [{ getMockScene }, { fromFrameGeometry }] = await Promise.all([
            import('../scene/mockData'),
            import('../scene/sceneData'),
        ]);

        let data;
        try {
            const frames = await api.getFrames(asset.id, FROM, TO);
            data = frames.geometry && frames.geometry.nodes.length > 0
                ? fromFrameGeometry(frames.geometry, asset.id)
                : getMockScene(asset.id);
        } catch {
            data = getMockScene(asset.id);
        }

        canvasHost.innerHTML = '';
        if (hasWebGL()) {
            const { Scene3D } = await import('../scene/Scene3D');
            scene = new Scene3D(canvasHost, data, rates);
        } else {
            const { Map2D } = await import('../fallback/Map2D');
            scene = new Map2D(canvasHost, data);
        }
    } catch (err) {
        canvasHost.innerHTML = `<p class="error">Error al cargar la escena: ${
            err instanceof Error ? err.message : String(err)
        }</p>`;
    }

    // Controles de animación
    const speedInput = root.querySelector<HTMLInputElement>('#speed')!;
    const speedVal = root.querySelector<HTMLSpanElement>('#speed-val')!;
    speedInput.addEventListener('input', () => {
        const s = parseFloat(speedInput.value);
        speedVal.textContent = `${s.toFixed(1)}×`;
        scene?.setAnimationSpeed(s);
    });

    root.querySelector<HTMLSelectElement>('#anim-mode')!.addEventListener('change', (e) => {
        scene?.setAnimationMode((e.target as HTMLSelectElement).value as 'surface' | 'subsurface' | 'both');
    });

    root.querySelector<HTMLSelectElement>('#color-mode')!.addEventListener('change', (e) => {
        scene?.setColorMode((e.target as HTMLSelectElement).value as 'by-phase' | 'total');
    });

    // Panel
    const panel = new ChartPanel(panelHost, {
        assetId: asset.id,
        initialUnits: asset.unitSystemDisplay,
        from: FROM,
        to: TO,
        onError: (err) => {
            if (err instanceof ApiError && err.status === 503) banner.show();
        },
    });

    let pollTimer: number | null = null;
    const tick = async (): Promise<void> => {
        try {
            await panel.refresh();
            banner.hide();
        } catch (err) {
            if (err instanceof ApiError && err.status === 503) banner.show();
        }
    };

    await tick();
    pollTimer = window.setInterval(tick, LIVE_POLL_INTERVAL_MS);

    window.addEventListener('beforeunload', () => {
        if (pollTimer !== null) clearInterval(pollTimer);
        panel.dispose();
        banner.dispose();
        scene?.dispose();
    }, { once: true });
}