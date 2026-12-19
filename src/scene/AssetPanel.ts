import type { RegisteredAsset } from './assetRegistry';

export interface AssetPanelCallbacks {
    onExplodeToggle: (on: boolean) => void;
    onPartHover: (partId: string | null) => void;
    onPartClick: (partId: string | null) => void;
    onClose: () => void;
}

export class AssetPanel {
    private el: HTMLElement;
    private partsList: HTMLElement;
    private nameEl: HTMLElement;
    private subtitleEl: HTMLElement;
    private explodeBtn: HTMLButtonElement;
    private descTitle: HTMLElement;
    private descText: HTMLElement;
    private activePart: string | null = null;
    private cb: AssetPanelCallbacks;

    constructor(host: HTMLElement, cb: AssetPanelCallbacks) {
        this.cb = cb;
        this.el = document.createElement('div');
        this.el.className = 'asset-panel';
        this.el.hidden = true;
        this.el.innerHTML = `
      <header class="asset-panel-header">
        <div>
          <h3 data-name>—</h3>
          <div class="subtitle" data-subtitle></div>
        </div>
        <button class="asset-panel-close" data-close type="button" aria-label="Cerrar">×</button>
      </header>
      <button class="asset-panel-action" data-explode type="button" aria-pressed="false">Take apart</button>
      <ul class="asset-panel-parts" data-parts></ul>
      <div class="asset-panel-desc">
        <strong data-desc-title>Descripción</strong>
        <span data-desc-text>Hover sobre una parte para ver su descripción</span>
      </div>
    `;
        host.appendChild(this.el);

        this.nameEl = this.el.querySelector<HTMLElement>('[data-name]')!;
        this.subtitleEl = this.el.querySelector<HTMLElement>('[data-subtitle]')!;
        this.partsList = this.el.querySelector<HTMLElement>('[data-parts]')!;
        this.explodeBtn = this.el.querySelector<HTMLButtonElement>('[data-explode]')!;
        this.descTitle = this.el.querySelector<HTMLElement>('[data-desc-title]')!;
        this.descText = this.el.querySelector<HTMLElement>('[data-desc-text]')!;

        this.explodeBtn.addEventListener('click', () => {
            const on = this.explodeBtn.getAttribute('aria-pressed') !== 'true';
            this.explodeBtn.setAttribute('aria-pressed', String(on));
            this.explodeBtn.textContent = on ? 'Put together' : 'Take apart';
            this.cb.onExplodeToggle(on);
        });

        this.el.querySelector<HTMLButtonElement>('[data-close]')!.addEventListener('click', () => {
            this.cb.onClose();
        });
    }

    show(asset: RegisteredAsset, isExploded: boolean): void {
        this.activePart = null;
        this.el.hidden = false;

        this.nameEl.textContent = this.displayName(asset);
        this.subtitleEl.textContent = this.subtitle(asset);

        this.explodeBtn.setAttribute('aria-pressed', String(isExploded));
        this.explodeBtn.textContent = isExploded ? 'Put together' : 'Take apart';

        this.partsList.innerHTML = '';
        asset.parts.forEach((p, idx) => {
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'asset-panel-part';
            btn.dataset.part = p.id;
            btn.innerHTML = `<span class="num">${String(idx + 1).padStart(2, '0')}</span>${p.name}${p.downhole ? ' <span class="downhole-tag">downhole</span>' : ''}`;
            btn.addEventListener('pointerenter', () => {
                this.cb.onPartHover(p.id);
                this.showDesc(p.name, p.description);
            });
            btn.addEventListener('pointerleave', () => {
                this.cb.onPartHover(null);
                if (this.activePart) {
                    const pinned = asset.parts.find((x) => x.id === this.activePart);
                    if (pinned) this.showDesc(pinned.name, pinned.description);
                } else {
                    this.showDesc('Descripción', 'Hover sobre una parte para ver su descripción');
                }
            });
            btn.addEventListener('click', () => {
                const next = this.activePart === p.id ? null : p.id;
                this.activePart = next;
                this.partsList.querySelectorAll<HTMLElement>('.asset-panel-part')
                    .forEach((el) => el.toggleAttribute('data-active', el.dataset.part === next));
                this.cb.onPartClick(next);
                if (next) this.showDesc(p.name, p.description);
            });
            li.appendChild(btn);
            this.partsList.appendChild(li);
        });

        this.showDesc('Descripción', 'Hover sobre una parte para ver su descripción');
    }

    setExploded(on: boolean): void {
        this.explodeBtn.setAttribute('aria-pressed', String(on));
        this.explodeBtn.textContent = on ? 'Put together' : 'Take apart';
    }

    setActivePart(partId: string | null): void {
        this.activePart = partId;
        this.partsList.querySelectorAll<HTMLElement>('.asset-panel-part')
            .forEach((el) => el.toggleAttribute('data-active', el.dataset.part === partId));
    }

    hide(): void {
        this.el.hidden = true;
        this.activePart = null;
    }

    dispose(): void { this.el.remove(); }

    private showDesc(title: string, text: string): void {
        this.descTitle.textContent = title;
        this.descText.textContent = text;
    }

    private displayName(asset: RegisteredAsset): string {
        const named = asset.root.userData.assetName as string | undefined;
        if (named) return named;
        if (asset.key.startsWith('oil_tank_')) {
            const n = asset.key.replace('oil_tank_', '');
            return `Tanque de crudo ${n}`;
        }
        if (asset.kind === 'facility') {
            // Lookup en el catálogo
            const displayMap: Record<string, string> = {
                manifold: 'Manifold',
                separator: 'Separador trifásico',
                water_tank: 'Tanque de agua',
                flare: 'Tea (flare)',
                control_room: 'Sala de control',
                compressor: 'Compresor de gas',
            };
            return displayMap[asset.key] ?? asset.key.replace(/_/g, ' ');
        }
        return asset.key.replace(/_/g, ' ');
    }

    private subtitle(asset: RegisteredAsset): string {
        return asset.kind === 'well' ? 'Pozo' : 'Facilidad';
    }
}