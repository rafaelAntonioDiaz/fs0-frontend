import { requireAuth } from '../auth/auth';
import { getSelectedAsset } from '../state/asset';
import { ChartPanel } from '../panel/ChartPanel';
import { StaleBanner } from '../panel/StaleBanner';
import { ApiError } from '../api/client';

const LIVE_POLL_INTERVAL_MS = 5000;

interface SceneApi {
    dispose: () => void;
    setAnimationSpeed?: (s: number) => void;
    setAnimationMode?: (m: 'surface' | 'subsurface' | 'both') => void;
    setColorMode?: (m: 'by-phase' | 'total') => void;
    setYear?: (y: number) => void;
    setXray?: (on: boolean) => void;
    setTheme?: (dark: boolean) => void;
}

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
          <div class="fs0-controls">
            <label class="year-slider">
              Año <span id="year-label">0.0</span> / 15
              <input type="range" id="year" min="0" max="15" step="0.1" value="0" />
            </label>
            <div class="toggle-row">
              <button type="button" id="toggle-xray" aria-pressed="true">X-ray</button>
              <button type="button" id="toggle-theme" aria-pressed="false">Tema oscuro</button>
            </div>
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

    // Crear la escena (desde catálogo — no necesita /frames)
    let scene: SceneApi | null = null;
    try {
        const { hasWebGL } = await import('../fallback/webgl');
        canvasHost.innerHTML = '';
        if (hasWebGL()) {
            const { Scene3D } = await import('../scene/Scene3D');
            scene = new Scene3D(canvasHost);
        } else {
            const { getMockScene } = await import('../scene/mockData');
            const { Map2D } = await import('../fallback/Map2D');
            scene = new Map2D(canvasHost, getMockScene(asset.id));
        }
    } catch (err) {
        canvasHost.innerHTML = `<p class="error">Error al cargar la escena: ${
            err instanceof Error ? err.message : String(err)
        }</p>`;
    }

    // Handlers (una sola vez)
    const yearInput = root.querySelector<HTMLInputElement>('#year')!;
    const yearLabel = root.querySelector<HTMLSpanElement>('#year-label')!;
    yearInput.addEventListener('input', () => {
        const y = parseFloat(yearInput.value);
        yearLabel.textContent = y.toFixed(1);
        scene?.setYear?.(y);
    });

    const xrayBtn = root.querySelector<HTMLButtonElement>('#toggle-xray')!;
    let xrayOn = true;
    xrayBtn.setAttribute('aria-pressed', 'true');
    xrayBtn.addEventListener('click', () => {
        xrayOn = !xrayOn;
        xrayBtn.setAttribute('aria-pressed', String(xrayOn));
        scene?.setXray?.(xrayOn);
    });

    const themeBtn = root.querySelector<HTMLButtonElement>('#toggle-theme')!;
    let darkTheme = false;
    themeBtn.addEventListener('click', () => {
        darkTheme = !darkTheme;
        themeBtn.setAttribute('aria-pressed', String(darkTheme));
        scene?.setTheme?.(darkTheme);
    });

    const speedInput = root.querySelector<HTMLInputElement>('#speed')!;
    const speedVal = root.querySelector<HTMLSpanElement>('#speed-val')!;
    speedInput.addEventListener('input', () => {
        const s = parseFloat(speedInput.value);
        speedVal.textContent = `${s.toFixed(1)}×`;
        scene?.setAnimationSpeed?.(s);
    });

    root.querySelector<HTMLSelectElement>('#anim-mode')!.addEventListener('change', (e) => {
        scene?.setAnimationMode?.((e.target as HTMLSelectElement).value as 'surface' | 'subsurface' | 'both');
    });

    root.querySelector<HTMLSelectElement>('#color-mode')!.addEventListener('change', (e) => {
        scene?.setColorMode?.((e.target as HTMLSelectElement).value as 'by-phase' | 'total');
    });

    // Panel uPlot (series live de TDengine)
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