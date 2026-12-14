import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { api } from '../api/client';
import { convert, label, type UnitSystem } from './units';

export interface ChartPanelOptions {
    assetId: string;
    initialUnits: UnitSystem;
    from?: string;
    to?: string;
    onError?: (err: unknown) => void;
}

interface Series {
    metric: string;
    values: number[];
}

export class ChartPanel {
    private assetId: string;
    private units: UnitSystem;
    private from?: string;
    private to?: string;
    private chart: uPlot | null = null;
    private container: HTMLElement;
    private status: HTMLElement;
    private times: number[] = [];
    private series: Series[] = [];
    private onError?: (err: unknown) => void;

    constructor(host: HTMLElement, opts: ChartPanelOptions) {
        this.assetId = opts.assetId;
        this.units = opts.initialUnits;
        this.onError = opts.onError;
        this.from = opts.from;
        this.to = opts.to;
        host.innerHTML = `
      <div class="panel-header">
        <h2>Producción</h2>
        <div class="unit-switch">
          <button data-units="field" class="${this.units === 'field' ? 'active' : ''}">Campo</button>
          <button data-units="metric" class="${this.units === 'metric' ? 'active' : ''}">Métrico</button>
        </div>
      </div>
      <div class="panel-body">
        <p class="muted" data-status>Cargando…</p>
        <div data-chart></div>
      </div>
    `;

        this.container = host.querySelector<HTMLElement>('[data-chart]')!;
        this.status = host.querySelector<HTMLElement>('[data-status]')!;

        host.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const next = btn.dataset.units as UnitSystem;
                if (next === this.units) return;
                this.units = next;
                host.querySelectorAll<HTMLButtonElement>('[data-units]').forEach((b) => {
                    b.classList.toggle('active', b.dataset.units === next);
                });
                if (this.times.length > 0) this.render();
            });
        });

        window.addEventListener('resize', this.handleResize);
    }

    async refresh(): Promise<void> {
        try {
            const frames = await api.getFrames(this.assetId, this.from, this.to);
            const hasReal = Array.isArray(frames.series) && frames.series.length > 0;

            if (hasReal) {
                this.times = [];
                this.series = [];
                // Agrupar por well (primer pozo) y métricas disponibles
                const byWell = new Map<string, { name: string; metrics: Record<string, number[]> }>();
                for (const s of frames.series) {
                    if (!byWell.has(s.wellId)) {
                        byWell.set(s.wellId, { name: s.wellName, metrics: {} });
                    }
                    byWell.get(s.wellId)!.metrics[s.metric] = s.points.map((p) => p.value);
                }
                const first = byWell.values().next().value;
                if (first) {
                    const firstWell = frames.series.filter((s) => s.wellId ===
                        frames.series[0].wellId)[0];
                    this.times = firstWell.points.map((p) => Math.floor(p.ts / 1000));
                    this.series = [
                        { metric: 'oil_bbl',   values: first.metrics['oil_bbl']   ?? [] },
                        { metric: 'gas_mscf',  values: first.metrics['gas_mscf']  ?? [] },
                        { metric: 'water_bbl', values: first.metrics['water_bbl'] ?? [] },
                    ];
                }
                this.status.textContent = `${this.times.length} puntos · ${byWell.size} pozos`;
            } else {
                this.loadDemo();
                this.status.textContent = `${this.times.length} puntos (demo — /frames vacío)`;
            }

            this.render();
        } catch (err) {
            this.status.textContent = 'Error al cargar datos';
            this.onError?.(err);
            throw err;
        }
    }

    dispose(): void {
        window.removeEventListener('resize', this.handleResize);
        this.chart?.destroy();
        this.chart = null;
    }

    private handleResize = (): void => {
        if (!this.chart) return;
        const w = this.container.clientWidth || 320;
        this.chart.setSize({ width: w, height: 220 });
    };

    private render(): void {
        if (this.times.length === 0) return;

        const data: uPlot.AlignedData = [
            this.times,
            ...this.series.map((s) => s.values.map((v) => convert(v, s.metric, this.units))),
        ];

        const seriesDef: uPlot.Series[] = [
            { label: 'Fecha' },
            ...this.series.map((s) => ({
                label: `${s.metric} (${label(s.metric, this.units)})`,
                stroke:
                    s.metric === 'oil_bbl'   ? '#22c55e' :
                        s.metric === 'gas_mscf'  ? '#ef4444' :
                            '#3b82f6',
                width: 2,
            })),
        ];

        const opts: uPlot.Options = {
            width: this.container.clientWidth || 320,
            height: 220,
            legend: { show: true },
            cursor: { drag: { x: true, y: false } },
            scales: { x: { time: true } },
            axes: [
                { stroke: '#8b98a5', grid: { stroke: '#2a3441' } },
                { stroke: '#8b98a5', grid: { stroke: '#2a3441' }, size: 70 },
            ],
            series: seriesDef,
        };

        this.chart?.destroy();
        this.chart = new uPlot(opts, data, this.container);
    }

    private loadDemo(): void {
        const start = Date.UTC(2024, 0, 1) / 1000;
        const days = 30;
        const times: number[] = [];
        const oil: number[] = [];
        const gas: number[] = [];
        const water: number[] = [];

        // Determinista (mismo resultado en cada refresh)
        for (let i = 0; i < days; i++) {
            times.push(start + i * 86400);
            const t = i / days;
            const wobble = Math.sin(t * Math.PI * 4) * 30;
            oil.push(950 + 220 * Math.sin(t * Math.PI * 2) + wobble);
            gas.push(880 + 180 * Math.cos(t * Math.PI * 2) + wobble);
            water.push(255 + 40 * Math.sin(t * Math.PI * 4));
        }

        this.times = times;
        this.series = [
            { metric: 'oil_bbl',   values: oil },
            { metric: 'gas_mscf',  values: gas },
            { metric: 'water_bbl', values: water },
        ];
    }
}