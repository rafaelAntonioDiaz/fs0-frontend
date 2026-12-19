import type { PhysicsModel } from '../model/PhysicsModel';

export class ChartSvg {
    private el: HTMLElement;
    private svg: SVGSVGElement;
    private physics: PhysicsModel;

    constructor(host: HTMLElement, physics: PhysicsModel) {
        this.physics = physics;
        this.el = document.createElement('div');
        this.el.className = 'chart-svg-wrap';
        this.el.innerHTML = `<div class="chart-svg-title">Producción del campo · 15 años · modelo</div>`;
        const svgNS = 'http://www.w3.org/2000/svg';
        this.svg = document.createElementNS(svgNS, 'svg') as SVGSVGElement;
        this.svg.setAttribute('viewBox', '0 0 600 160');
        this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
        this.svg.classList.add('chart-svg');
        this.el.appendChild(this.svg);
        host.appendChild(this.el);
    }

    render(currentYear: number, optimised: boolean, optAt: number): void {
        const W = 600, H = 160, top = 16, bot = 130, left = 12, right = W - 12;
        const x = (yr: number) => left + (yr / 15) * (right - left);

        const basePts: [number, number][] = [];
        const optPts: [number, number][] = [];
        const wcPts: [number, number][] = [];

        // Escala: máximo entre base y opt (para que ambos quepan)
        let maxOil = 1;
        for (let yr = 0; yr <= 15.001; yr += 0.25) {
            const b = this.physics.fieldAtWithOptimisation(yr, false);
            maxOil = Math.max(maxOil, b.oil);
            if (optimised) {
                const o = this.physics.fieldAtWithOptimisation(yr, true, optAt);
                maxOil = Math.max(maxOil, o.oil);
            }
        }

        for (let yr = 0; yr <= 15.001; yr += 0.25) {
            const b = this.physics.fieldAtWithOptimisation(yr, false);
            basePts.push([x(yr), bot - (b.oil / maxOil) * (bot - top)]);
            wcPts.push([x(yr), bot - b.wc * (bot - top)]);
            if (optimised) {
                const o = this.physics.fieldAtWithOptimisation(yr, true, optAt);
                optPts.push([x(yr), bot - (o.oil / maxOil) * (bot - top)]);
            }
        }

        const P = (pts: [number, number][]) =>
            'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L');

        let s = '';
        // Grid + años
        for (let i = 0; i <= 15; i += 3) {
            s += `<line x1="${x(i)}" y1="${top}" x2="${x(i)}" y2="${bot}" stroke="#415a77" stroke-opacity="0.3" stroke-width="1"/>`;
            s += `<text x="${x(i) + 2}" y="${H - 6}" fill="#9aa5b1" font-size="9" font-family="ui-monospace,Menlo,monospace">Y${i}</text>`;
        }
        s += `<line x1="${left}" y1="${bot}" x2="${right}" y2="${bot}" stroke="#415a77" stroke-width="1"/>`;

        // Aceite base (área + línea naranja)
        s += `<path d="${P(basePts)}L${right} ${bot}L${left} ${bot}Z" fill="rgba(244,162,97,0.22)" stroke="#f4a261" stroke-width="1.5"/>`;
        // Water cut (línea azul dashed)
        s += `<path d="${P(wcPts)}" fill="none" stroke="#2f7fd0" stroke-width="1.2" stroke-dasharray="3,2"/>`;

        // Curva optimizada
        if (optimised && optPts.length) {
            s += `<path d="${P(optPts)}" fill="none" stroke="#16a085" stroke-width="2.4"/>`;
            const optX = x(optAt);
            s += `<line x1="${optX}" y1="${top}" x2="${optX}" y2="${bot}" stroke="#16a085" stroke-opacity="0.5" stroke-dasharray="2,2"/>`;
        }

        // Cursor
        s += `<line x1="${x(currentYear)}" y1="${top}" x2="${x(currentYear)}" y2="${bot}" stroke="#e9c46a" stroke-width="1.5"/>`;

        // Leyenda
        s += `<text x="${right}" y="12" text-anchor="end" fill="#f4a261" font-size="9">Aceite base</text>`;
        if (optimised) {
            s += `<text x="${right - 70}" y="12" text-anchor="end" fill="#16a085" font-size="9">Aceite optimizado</text>`;
        }

        this.svg.innerHTML = s;
    }

    dispose(): void { this.el.remove(); }
}