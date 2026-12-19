export interface HudState {
    oil: number;
    gas: number;
    wc: number;
    injection: number;
}

export class Hud {
    private el: HTMLElement;
    private oilEl: HTMLElement;
    private gasEl: HTMLElement;
    private wcEl: HTMLElement;
    private injEl: HTMLElement;

    constructor(host: HTMLElement) {
        this.el = document.createElement('div');
        this.el.className = 'fs0-hud';
        this.el.innerHTML = `
      <div class="hud-chip"><span>Oil</span><b data-oil>0<i>bbl/d</i></b></div>
      <div class="hud-chip"><span>Gas</span><b data-gas>0<i>MMscf/d</i></b></div>
      <div class="hud-chip"><span>Water cut</span><b data-wc>0<i>%</i></b></div>
      <div class="hud-chip"><span>Injection</span><b data-inj>0<i>bbl/d</i></b></div>
    `;
        host.appendChild(this.el);
        this.oilEl = this.el.querySelector<HTMLElement>('[data-oil]')!;
        this.gasEl = this.el.querySelector<HTMLElement>('[data-gas]')!;
        this.wcEl  = this.el.querySelector<HTMLElement>('[data-wc]')!;
        this.injEl = this.el.querySelector<HTMLElement>('[data-inj]')!;
    }

    update(s: HudState): void {
        this.setVal(this.oilEl, Math.round(s.oil).toLocaleString('en-US'), 'bbl/d');
        this.setVal(this.gasEl, s.gas.toFixed(2), 'MMscf/d');
        this.setVal(this.wcEl,  String(Math.round(s.wc * 100)), '%');
        this.setVal(this.injEl, Math.round(s.injection).toLocaleString('en-US'), 'bbl/d');
    }

    private setVal(el: HTMLElement, value: string, unit: string): void {
        const html = `${value}<i>${unit}</i>`;
        if (el.innerHTML !== html) el.innerHTML = html;
    }

    dispose(): void { this.el.remove(); }
}