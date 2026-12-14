export class StaleBanner {
    private el: HTMLElement;

    constructor(parent: HTMLElement) {
        this.el = document.createElement('div');
        this.el.className = 'stale-banner';
        this.el.hidden = true;
        this.el.textContent = 'Datos desactualizados — reconectando…';
        parent.appendChild(this.el);
    }

    show(): void { this.el.hidden = false; }
    hide(): void { this.el.hidden = true; }
    dispose(): void { this.el.remove(); }
}