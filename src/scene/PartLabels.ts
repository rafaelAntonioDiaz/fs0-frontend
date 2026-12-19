import * as THREE from 'three';
import type { RegisteredAsset } from './assetRegistry';

export class PartLabels {
    private el: HTMLDivElement;
    private tmp = new THREE.Vector3();
    private box = new THREE.Box3();

    constructor(host: HTMLElement) {
        this.el = document.createElement('div');
        this.el.className = 'part-label';
        this.el.style.display = 'none';
        host.appendChild(this.el);
    }

    /**
     * Muestra el label de UNA parte (la que el usuario está hovereando o
     * tiene pinned). Si `partId` es null o `explodeX < 0.5`, oculta el label.
     */
    update(
        camera: THREE.PerspectiveCamera,
        hostRect: DOMRect,
        asset: RegisteredAsset | null,
        explodeX: number,
        partId: string | null,
    ): void {
        if (!asset || explodeX < 0.5 || !partId) {
            this.el.style.display = 'none';
            return;
        }

        const idx = asset.parts.findIndex((p) => p.id === partId);
        if (idx < 0) {
            this.el.style.display = 'none';
            return;
        }
        const part = asset.parts[idx];

        // Bounding box real de la parte (ya con explosión aplicada en su grupo)
        this.box.setFromObject(part.group);
        if (this.box.isEmpty()) {
            this.el.style.display = 'none';
            return;
        }

        // 14 unidades ARRIBA del top del bbox
        this.box.getCenter(this.tmp);
        this.tmp.y = this.box.max.y + 14;
        this.tmp.project(camera);

        if (this.tmp.z > 1) {
            this.el.style.display = 'none';
            return;
        }

        const text = `${String(idx + 1).padStart(2, '0')} ${part.name}`;
        if (this.el.textContent !== text) this.el.textContent = text;

        const sx = ((this.tmp.x + 1) / 2) * hostRect.width;
        const sy = ((1 - this.tmp.y) / 2) * hostRect.height;

        this.el.style.display = '';
        this.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
    }

    dispose(): void {
        this.el.remove();
    }
}