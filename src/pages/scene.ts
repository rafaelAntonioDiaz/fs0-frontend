import { requireAuth } from '../auth/auth';
import { getSelectedAsset } from '../state/asset';
import { ChartPanel } from '../panel/ChartPanel';
import { StaleBanner } from '../panel/StaleBanner';
import { ApiError } from '../api/client';
import { CATALOG } from '../catalog/loader';
import { buildModelFromCatalog } from '../model/PhysicsModel';
import { narrateWell, narrateField } from '../model/AINarrative';
import { Hud } from '../scene/Hud';
import { ChartSvg } from '../panel/ChartSvg';
import type { WellConfig } from '../catalog/types';
import type { RegisteredAsset } from '../scene/assetRegistry';
import type { WellBeaconState } from '../scene/FieldBuilder';
import { CAMERA_PRESETS, type CameraPresetKey } from '../scene/CameraPresets';

const LIVE_POLL_INTERVAL_MS = 5000;
const YEAR_PER_SECOND = 0.5;

interface SceneApi {
    dispose: () => void;
    setAnimationSpeed?: (s: number) => void;
    setAnimationMode?: (m: 'surface' | 'subsurface' | 'both') => void;
    setColorMode?: (m: 'by-phase' | 'total') => void;
    setYear?: (y: number) => void;
    setXray?: (on: boolean) => void;
    setTheme?: (dark: boolean) => void;
    setWellStates?: (states: Map<string, WellBeaconState>) => void;
    setFlowRate?: (factor: number) => void;
}

export async function renderScene(root: HTMLElement): Promise<void> {
    requireAuth();

    const asset = getSelectedAsset();
    if (!asset) { window.location.href = '/app'; return; }
    const presetButtons = (Object.keys(CAMERA_PRESETS) as CameraPresetKey[])
        .map((key) => `<button type="button" data-camera-preset="${key}">${CAMERA_PRESETS[key].label}</button>`)
        .join('');

    root.innerHTML = `
    <main class="scene-page">
      <div id="stale-host"></div>
      <header class="scene-header">
        <div class="scene-header-brand">
          <img src="/logo-gpl.png" alt="Geo Petro Litix AI" class="brand-logo" />
          <div>
            <h1>${asset.name}</h1>
            <p class="muted">${asset.type} · ${asset.crs} · unidades: ${asset.unitSystemDisplay}</p>
          </div>
        </div>
        <a href="/app" class="btn-secondary">← Volver a activos</a>
      </header>
      <section class="scene-content">
        <div class="scene-canvas" id="scene-canvas">
          <p class="loading">Cargando escena 3D…</p>
        </div>
        <aside class="side-panel" id="side-panel">
          <div id="asset-panel-host"></div>
            <div class="camera-presets-section">
                <h3>Vistas</h3>
                <div class="camera-presets">
                    ${presetButtons}
            </div>
          </div>
          <div class="anim-controls">
            <h3>Animación</h3>
            <label>Modo
              <select id="anim-mode">
                <option value="surface">Superficie</option>
                <option value="subsurface">Subsuelo</option>
                <option value="both" selected>Ambos</option>
              </select>
            </label>
            <label>Color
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
              <button type="button" id="toggle-play" aria-pressed="false">▶ Play</button>
              <button type="button" id="toggle-xray" aria-pressed="true">X-ray</button>
              <button type="button" id="toggle-theme" aria-pressed="false">Tema oscuro</button>
            </div>
            <button type="button" id="optimise" aria-pressed="false">Aplicar optimización IA</button>
          </div>
          <div id="narrative-host" class="narrative" data-state="ok"></div>
          <div id="chart-svg-host"></div>
          <div id="chart-panel-host"></div>
        </aside>
      </section>
    </main>
  `;

    const banner = new StaleBanner(root.querySelector<HTMLElement>('#stale-host')!);
    const canvasHost = root.querySelector<HTMLElement>('#scene-canvas')!;
    const assetPanelHost = root.querySelector<HTMLElement>('#asset-panel-host')!;
    const panelHost = root.querySelector<HTMLElement>('#chart-panel-host')!;
    const chartSvgHost = root.querySelector<HTMLElement>('#chart-svg-host')!;
    const narrativeHost = root.querySelector<HTMLElement>('#narrative-host')!;

    const FROM = '2024-01-01T00:00:00Z';
    const TO = '2024-01-31T23:59:59Z';

    // Modelo físico + HUD + Chart SVG (antes de la escena 3D para que el HUD exista sobre el canvas)
    const physics = buildModelFromCatalog([...CATALOG.wells.values()]);
    canvasHost.innerHTML = '';
    const hud = new Hud(canvasHost);
    const chartSvg = new ChartSvg(chartSvgHost, physics);

    let currentYear = 0;
    let playing = false;
    let selectedWell: WellConfig | null = null;

    const updateNarrative = (): void => {
        const n = selectedWell
            ? narrateWell(selectedWell, physics.wellState(selectedWell, currentYear), physics)
            : narrateField([...CATALOG.wells.values()], physics, currentYear);
        narrativeHost.dataset.state = n.state;
        narrativeHost.innerHTML = `<div class="narrative-title">${n.title}</div><div class="narrative-text">${n.text}</div>`;
    };

    const initialOil = physics.fieldAt(0).oil;

    // Declarar `scene` ANTES de refreshDerived/refreshIndicators (evita TDZ)
    let scene: SceneApi | null = null;

    const refreshIndicators = (): void => {
        if (!scene) return;   // ← guard: si aún no hay escena, no-op
        const wellStates = new Map<string, WellBeaconState>();
        for (const w of CATALOG.wells.values()) {
            if (w.lift_type === 'water_injector') continue;
            const kind = physics.classifyWell(w, currentYear);
            const s = physics.wellState(w, currentYear);
            const initOil = Number(w.physical.initial_oil_bopd ?? 800);
            wellStates.set(w.id, { kind, rate: Math.min(1, s.oil / initOil) });
        }
        scene.setWellStates?.(wellStates);

        const f = physics.fieldAt(currentYear);
        const flowFactor = Math.max(0.2, Math.min(1, f.oil / initialOil));
        scene.setFlowRate?.(flowFactor);
        scene.setFlareIntensity?.(flowFactor);
    };

    const refreshDerived = (): void => {
        const f = physics.fieldAt(currentYear);
        const injection = f.liq * 1.05;
        const gasMmscf = (f.oil * 600) / 1e6;
        hud.update({ oil: f.oil, gas: gasMmscf, wc: f.wc, injection });
        chartSvg.render(currentYear, physics.isOptimised(), physics.getOptAt());
        updateNarrative();
        refreshIndicators();
    };

    // 1. Pintar HUD + chart + narrativa con año 0 (antes de crear la escena: no bloquea)
    refreshDerived();

    // Estado de UI (necesario para sincronizar con la escena tras crearla)
    let xrayOn = true;
    let darkTheme = false;

    // 2. Crear la escena (async — WebGL tarda ~6-8s)
    try {
        const { hasWebGL } = await import('../fallback/webgl');
        if (hasWebGL()) {
            const { Scene3D } = await import('../scene/Scene3D');
            scene = new Scene3D(canvasHost, {
                panelHost: assetPanelHost,
                onSelectionChange: (selected: RegisteredAsset | null) => {
                    if (selected?.kind === 'well') {
                        selectedWell = CATALOG.wells.get(selected.key) ?? null;
                    } else {
                        selectedWell = null;
                    }
                    updateNarrative();
                },
            });
        } else {
            const { getMockScene } = await import('../scene/mockData');
            const { Map2D } = await import('../fallback/Map2D');
            scene = new Map2D(canvasHost, getMockScene(asset.id));
        }
    } catch (err) {
        canvasHost.innerHTML += `<p class="error">Error al cargar la escena: ${
            err instanceof Error ? err.message : String(err)
        }</p>`;
    }

    // 3. Sincronizar la escena recién creada con el estado actual (year=0)
    refreshIndicators();
    // Sync estado inicial de la escena con los controles UI (bug fix: xray estaba desincronizado)
    scene?.setXray?.(xrayOn);
    scene?.setTheme?.(darkTheme);
    // Año + play/pause
    const yearInput = root.querySelector<HTMLInputElement>('#year')!;
    const yearLabel = root.querySelector<HTMLSpanElement>('#year-label')!;
    const playBtn = root.querySelector<HTMLButtonElement>('#toggle-play')!;

    let playRaf: number | null = null;
    let lastPlayTime = 0;

    const applyYear = (y: number): void => {
        currentYear = y;
        yearInput.value = y.toFixed(1);
        yearLabel.textContent = y.toFixed(1);
        scene?.setYear?.(y);
        refreshDerived();
    };

    const stopPlay = (): void => {
        playing = false;
        playBtn.setAttribute('aria-pressed', 'false');
        playBtn.textContent = '▶ Play';
        if (playRaf !== null) { cancelAnimationFrame(playRaf); playRaf = null; }
    };

    const tickPlay = (now: number): void => {
        if (!playing) return;
        const dt = (now - lastPlayTime) / 1000;
        lastPlayTime = now;
        const next = Math.min(15, currentYear + dt * YEAR_PER_SECOND);
        applyYear(next);
        if (next >= 15) { stopPlay(); return; }
        playRaf = requestAnimationFrame(tickPlay);
    };

    playBtn.addEventListener('click', () => {
        if (playing) stopPlay();
        else {
            if (currentYear >= 15) applyYear(0);
            playing = true;
            playBtn.setAttribute('aria-pressed', 'true');
            playBtn.textContent = '⏸ Pausa';
            lastPlayTime = performance.now();
            playRaf = requestAnimationFrame(tickPlay);
        }
    });

    yearInput.addEventListener('input', () => {
        if (playing) stopPlay();
        applyYear(parseFloat(yearInput.value));
    });

    // Optimización IA
    const optimizeBtn = root.querySelector<HTMLButtonElement>('#optimise')!;
    optimizeBtn.addEventListener('click', () => {
        const next = !physics.isOptimised();
        physics.setOptimised(next, currentYear);
        optimizeBtn.setAttribute('aria-pressed', String(next));
        optimizeBtn.textContent = next ? 'Quitar optimización IA' : 'Aplicar optimización IA';
        refreshDerived();
    });

    // X-ray / theme
    const xrayBtn = root.querySelector<HTMLButtonElement>('#toggle-xray')!;
    xrayBtn.setAttribute('aria-pressed', String(xrayOn));   // ← ya no declara xrayOn
    xrayBtn.addEventListener('click', () => {
        xrayOn = !xrayOn;
        xrayBtn.setAttribute('aria-pressed', String(xrayOn));
        scene?.setXray?.(xrayOn);
    });

    const themeBtn = root.querySelector<HTMLButtonElement>('#toggle-theme')!;
    themeBtn.setAttribute('aria-pressed', String(darkTheme));
    themeBtn.addEventListener('click', () => {
        darkTheme = !darkTheme;
        themeBtn.setAttribute('aria-pressed', String(darkTheme));
        document.documentElement.setAttribute('data-theme', darkTheme ? 'dark' : 'light');
        scene?.setTheme?.(darkTheme);
    });

    // Al salir de la escena, volver al tema por defecto
    window.addEventListener('beforeunload', () => {
        document.documentElement.removeAttribute('data-theme');
    }, { once: true });

    // Modo / color
    root.querySelector<HTMLSelectElement>('#anim-mode')!.addEventListener('change', (e) => {
        scene?.setAnimationMode?.((e.target as HTMLSelectElement).value as 'surface' | 'subsurface' | 'both');
    });
    root.querySelector<HTMLSelectElement>('#color-mode')!.addEventListener('change', (e) => {
        scene?.setColorMode?.((e.target as HTMLSelectElement).value as 'by-phase' | 'total');
    });
    // Camera presets (vistas)
    root.querySelectorAll<HTMLButtonElement>('[data-camera-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.cameraPreset as CameraPresetKey;
            scene?.setCameraPreset?.(key);
        });
    });
    // uPlot live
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

    // Lanzar el primer poll SIN bloquear el render
    tick().catch(() => { /* silencioso: el banner se encarga */ });
    pollTimer = window.setInterval(tick, LIVE_POLL_INTERVAL_MS);

    window.addEventListener('beforeunload', () => {
        if (pollTimer !== null) clearInterval(pollTimer);
        if (playRaf !== null) cancelAnimationFrame(playRaf);
        panel.dispose();
        banner.dispose();
        hud.dispose();
        chartSvg.dispose();
        scene?.dispose();
    }, { once: true });
}

interface SceneApi {
    dispose: () => void;
    setAnimationSpeed?: (s: number) => void;
    setAnimationMode?: (m: 'surface' | 'subsurface' | 'both') => void;
    setColorMode?: (m: 'by-phase' | 'total') => void;
    setYear?: (y: number) => void;
    setXray?: (on: boolean) => void;
    setTheme?: (dark: boolean) => void;
    setWellStates?: (states: Map<string, WellBeaconState>) => void;
    setFlowRate?: (factor: number) => void;
    setCameraPreset?: (key: CameraPresetKey) => void;
    setFlareIntensity?: (factor: number) => void;
}