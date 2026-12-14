import type { SceneData } from '../scene/types';

const PADDING = 60;

export class Map2D {
    private canvas: HTMLCanvasElement;
    private data: SceneData;
    private resizeHandler: () => void;

    constructor(host: HTMLElement, data: SceneData) {
        this.data = data;
        this.canvas = document.createElement('canvas');
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.display = 'block';
        host.appendChild(this.canvas);

        this.resizeHandler = () => this.draw();
        window.addEventListener('resize', this.resizeHandler);
        requestAnimationFrame(() => this.draw());
    }

    private draw(): void {
        const dpr = window.devicePixelRatio || 1;
        const parent = this.canvas.parentElement;
        const w = parent?.clientWidth || 800;
        const h = parent?.clientHeight || 600;

        this.canvas.width = w * dpr;
        this.canvas.height = h * dpr;

        const ctx = this.canvas.getContext('2d');
        if (!ctx) return;
        ctx.scale(dpr, dpr);

        ctx.fillStyle = '#0f1419';
        ctx.fillRect(0, 0, w, h);

        const allX = this.data.nodes.map((n) => n.x);
        const allY = this.data.nodes.map((n) => n.y);
        const minX = Math.min(...allX) - 50;
        const maxX = Math.max(...allX) + 50;
        const minY = Math.min(...allY) - 50;
        const maxY = Math.max(...allY) + 50;
        const spanX = maxX - minX;
        const spanY = maxY - minY;
        const scale = Math.min((w - PADDING * 2) / spanX, (h - PADDING * 2) / spanY);
        const offsetX = (w - spanX * scale) / 2 - minX * scale;
        const offsetY = (h - spanY * scale) / 2 - minY * scale;
        const px = (x: number) => offsetX + x * scale;
        const py = (y: number) => offsetY + y * scale;

        // Pipelines
        for (const p of this.data.pipelines) {
            const from = this.data.nodes.find((n) => n.id === p.fromId);
            const to = this.data.nodes.find((n) => n.id === p.toId);
            if (!from || !to) continue;
            ctx.strokeStyle =
                p.phase === 'oil' ? 'rgba(34,197,94,0.7)' :
                    p.phase === 'water' ? 'rgba(59,130,246,0.7)' :
                        p.phase === 'gas' ? 'rgba(239,68,68,0.7)' :
                            'rgba(74,158,255,0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px(from.x), py(from.y));
            ctx.lineTo(px(to.x), py(to.y));
            ctx.stroke();
        }

        // Nodes
        for (const n of this.data.nodes) {
            const color =
                n.kind === 'well' ? '#22c55e' :
                    n.kind === 'oil_tank' ? '#22c55e' :
                        n.kind === 'water_tank' ? '#3b82f6' :
                            n.kind === 'flare' ? '#ef4444' :
                                '#8b98a5';
            const r = n.kind === 'well' ? 6 :
                n.kind === 'flare' ? 6 :
                    n.kind.endsWith('_tank') ? 12 : 8;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(px(n.x), py(n.y), r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Etiquetas
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        for (const n of this.data.nodes) {
            const offset = n.kind === 'well' ? 16 : (n.kind.endsWith('_tank') ? 26 : 20);
            ctx.fillStyle = '#e6e6e6';
            ctx.fillText(n.name, px(n.x), py(n.y) - offset);
        }

        // Marca de modo 2D
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('Vista 2D (sin WebGL)', 12, 20);
    }

    dispose(): void {
        window.removeEventListener('resize', this.resizeHandler);
        this.canvas.remove();
    }
    setAnimationSpeed(_s: number): void {}
    setAnimationMode(_m: 'surface' | 'subsurface' | 'both'): void {}
    setColorMode(_m: 'by-phase' | 'total'): void {}
}