import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ProductionAnimation } from './ProductionAnimation';
import { WellboreLayer } from './WellboreLayer';
import { EarthBlock } from './EarthBlock';
import { FieldBuilder, type WellBeaconState } from './FieldBuilder';
import { catalogToSceneData } from './catalogSceneData';
import type { AnimationMode, ColorMode } from './ProductionAnimation';
import { findAsset, findPartGroup, getAllAssets, type RegisteredAsset } from './assetRegistry';
import { ExplodeController } from './ExplodeController';
import { PartLabels } from './PartLabels';
import { AssetPanel } from './AssetPanel';
import { CAMERA_PRESETS, type CameraPresetKey } from './CameraPresets';

const FLY_DURATION_DEFAULT = 1.6;
const FLY_DURATION_PRESET = 2.0;

export class Scene3D {
    private host: HTMLElement;
    private renderer: THREE.WebGLRenderer;
    private scene: THREE.Scene;
    private camera: THREE.PerspectiveCamera;
    private controls: OrbitControls;
    private animationId: number | null = null;
    private resizeHandler: () => void;
    private lastFrameTime = 0;
    private production: ProductionAnimation | null = null;
    private earth: EarthBlock | null = null;
    private fieldBuilder: FieldBuilder | null = null;

    private explode: ExplodeController;
    private labels: PartLabels;
    private panel: AssetPanel;
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private downAt: [number, number] | null = null;
    private selected: RegisteredAsset | null = null;
    private flyTo: {
        t: number;
        fromPos: THREE.Vector3;
        fromTarget: THREE.Vector3;
        toPos: THREE.Vector3;
        toTarget: THREE.Vector3;
        duration: number;
        arc: number;   // altura del arco a mitad de vuelo (0 = línea recta)
    } | null = null;
    private onSelectionChange?: (asset: RegisteredAsset | null) => void;

    constructor(host: HTMLElement, opts?: {
        panelHost?: HTMLElement;
        onSelectionChange?: (asset: RegisteredAsset | null) => void;
    }) {
        this.host = host;
        this.onSelectionChange = opts?.onSelectionChange;
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        this.renderer.setClearColor(0xf0f0f0);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        host.appendChild(this.renderer.domElement);

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf0f0f0);

        this.camera = new THREE.PerspectiveCamera(28, 1.6, 5, 5000);
        this.camera.position.set(420, 340, 460);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.target.set(-10, -50, 0);
        this.controls.maxPolarAngle = Math.PI * 0.49;
        this.controls.minDistance = 120;
        this.controls.maxDistance = 1500;
        this.controls.update();

        const hemi = new THREE.HemisphereLight(0xffffff, 0xbfb9ad, 0.75);
        this.scene.add(hemi);
        const sun = new THREE.DirectionalLight(0xffffff, 0.85);
        sun.position.set(-260, 420, 220);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.camera.left = -320; sun.shadow.camera.right = 320;
        sun.shadow.camera.top = 260; sun.shadow.camera.bottom = -260;
        sun.shadow.camera.near = 50; sun.shadow.camera.far = 1200;
        sun.shadow.bias = -0.0006;
        this.scene.add(sun);
        const fill = new THREE.DirectionalLight(0xffffff, 0.25);
        fill.position.set(300, 120, -200);
        this.scene.add(fill);

        this.earth = new EarthBlock();
        this.scene.add(this.earth);

        this.fieldBuilder = new FieldBuilder();
        this.scene.add(this.fieldBuilder);
        this.scene.add(new WellboreLayer());

        const sceneData = catalogToSceneData();
        this.production = new ProductionAnimation(sceneData, undefined);
        this.scene.add(this.production);

        // Interacción
        this.explode = new ExplodeController();
        this.labels = new PartLabels(host);
        const panelMount = opts?.panelHost ?? host;
        this.panel = new AssetPanel(panelMount, {
            onExplodeToggle: (on) => {
                if (!this.selected) return;
                this.explode.setExploded(this.selected, on);
            },
            onPartHover: (partId) => {
                if (!this.selected) return;
                this.explode.hoverPart(this.selected, partId);
            },
            onPartClick: (partId) => {
                if (!this.selected) return;
                this.explode.pinPart(this.selected, partId);
            },
            onClose: () => this.deselect(),
        });

        this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
        this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
        this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);

        this.resizeHandler = () => this.resize();
        window.addEventListener('resize', this.resizeHandler);
        this.resize();

        this.lastFrameTime = performance.now();
        this.animate();
    }

    // -------------------- Handlers --------------------

    private onPointerDown = (e: PointerEvent): void => {
        this.downAt = [e.clientX, e.clientY];
        this.flyTo = null;   // interacción manual cancela animación de cámara
    };

    private onPointerUp = (e: PointerEvent): void => {
        if (!this.downAt) return;
        const dx = e.clientX - this.downAt[0];
        const dy = e.clientY - this.downAt[1];
        this.downAt = null;
        if (Math.hypot(dx, dy) > 6) return; // fue drag, no click

        const hit = this.raycastAsset(e);
        if (hit) {
            const isSameExploded = this.selected === hit.asset && this.explode.isExploded(hit.asset);
            if (isSameExploded && hit.partId) {
                this.explode.pinPart(hit.asset, hit.partId);
                this.panel.setActivePart(hit.partId);
            } else {
                this.select(hit.asset);
            }
        } else {
            this.deselect();
        }
    };

    private onPointerMove = (e: PointerEvent): void => {
        if (e.buttons) return;
        if (!this.selected || !this.explode.isExploded(this.selected)) {
            // hover sobre assets (cursor pointer) cuando no hay exploded
            const hit = this.raycastAsset(e);
            this.renderer.domElement.style.cursor = hit ? 'pointer' : '';
            return;
        }
        // Hover sobre parts cuando exploded
        const hit = this.raycastAsset(e);
        this.renderer.domElement.style.cursor = hit ? 'pointer' : '';
        if (hit && hit.asset === this.selected && hit.partId) {
            this.explode.hoverPart(this.selected, hit.partId);
        } else {
            this.explode.hoverPart(this.selected, null);
        }
    };

    private raycastAsset(e: PointerEvent): { asset: RegisteredAsset; partId: string | null } | null {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.scene.children, true);
        for (const h of hits) {
            const asset = findAsset(h.object);
            if (asset) {
                const partGroup = findPartGroup(h.object);
                return { asset, partId: partGroup?.userData.partId ?? null };
            }
        }
        return null;
    }

    private select(asset: RegisteredAsset): void {
        if (this.selected && this.selected !== asset) {
            this.explode.setExploded(this.selected, false);
            this.explode.hoverPart(this.selected, null);
            this.explode.pinPart(this.selected, null);
        }
        this.selected = asset;
        this.panel.show(asset, this.explode.isExploded(asset));
        this.onSelectionChange?.(asset);

        // FlyTo gentil al asset seleccionado — centra sin ser abrupto
        this.flyToAsset(asset);
    }

    /** Centra la cámara en un asset con transición suave (sin deseleccionar). */
    private flyToAsset(asset: RegisteredAsset): void {
        const bbox = new THREE.Box3().setFromObject(asset.root);
        if (bbox.isEmpty()) return;
        const center = bbox.getCenter(new THREE.Vector3());
        const size = bbox.getSize(new THREE.Vector3());

        // Cap de altura: torres (control room 90m, flare 110m) inflan el centro
        // del bbox a mitad de torre. El edificio está en la base. Mirar a 30m
        // sobre la base mantiene el edificio en el encuadre.
        const MAX_VISUAL_HEIGHT = 30;
        if (center.y - bbox.min.y > MAX_VISUAL_HEIGHT) {
            center.y = bbox.min.y + MAX_VISUAL_HEIGHT;
        }

        const dist = Math.max(140, size.length() * 2.2);

        // Resetear deltas pendientes del OrbitControls (micro-movimientos del click)
        // Sin esto, controls.update() con damping puede mover la cámara en el primer frame del flyTo.
        this.controls.enableDamping = false;
        this.controls.update();                 // vacía sphericalDelta residual
        this.controls.enableDamping = true;

        const dir = this.camera.position.clone().sub(this.controls.target);
        if (dir.lengthSq() < 0.01) dir.set(0.6, 0.5, 0.65);
        dir.normalize();

        const toPos = center.clone().add(dir.multiplyScalar(dist));
        const travelDist = this.camera.position.distanceTo(toPos);

        this.flyTo = {
            t: 0,
            fromPos: this.camera.position.clone(),
            fromTarget: this.controls.target.clone(),
            toPos,
            toTarget: center,
            duration: FLY_DURATION_DEFAULT,
            arc: Math.min(90, travelDist * 0.10),
        };
    }

    private deselect(): void {
        if (!this.selected) return;
        this.explode.setExploded(this.selected, false);
        this.explode.hoverPart(this.selected, null);
        this.explode.pinPart(this.selected, null);
        this.selected = null;
        this.panel.hide();
        this.onSelectionChange?.(null);
    }

    // -------------------- API pública --------------------

    setAnimationSpeed(speed: number): void { this.production?.setSpeed(speed); }
    setAnimationMode(mode: AnimationMode): void { this.production?.setMode(mode); }
    setColorMode(mode: ColorMode): void { this.production?.setColorMode(mode); }
    setWellStates(states: Map<string, WellBeaconState>): void {
        this.fieldBuilder?.setWellStates(states);
    }
    setFlowRate(factor: number): void {
        // factor 0..1 → production animation speed. Mínimo 0.2 para que no se congele.
        this.production?.setSpeed(0.2 + 0.8 * Math.max(0, Math.min(1, factor)));
    }
    setYear(year: number): void { this.earth?.setYear(year); }
    setXray(on: boolean): void { this.earth?.setXray(on); }
    setTheme(dark: boolean): void {
        this.earth?.setTheme(dark);
        this.scene.background = new THREE.Color(dark ? 0x0d1b2a : 0xf0f0f0);
    }
    /** Testing/e2e hook: selecciona un asset por su key del catálogo */
    selectAssetByKey(key: string): void {
        const asset = getAllAssets().get(key);
        if (asset) this.select(asset);
    }
    setCameraPreset(key: CameraPresetKey): void {
        // Deseleccionar (oculta el panel del asset)
        if (this.selected) {
            this.explode.setExploded(this.selected, false);
            this.explode.hoverPart(this.selected, null);
            this.explode.pinPart(this.selected, null);
            this.selected = null;
            this.panel.hide();
            this.onSelectionChange?.(null);
        }

        const preset = CAMERA_PRESETS[key];
        const target = new THREE.Vector3(...preset.target);
        const dir = new THREE.Vector3(...preset.direction).normalize();
        const toPos = target.clone().add(dir.multiplyScalar(preset.distance));
        this.controls.enableDamping = false;
        this.controls.update();
        this.controls.enableDamping = true;
        const dist = this.camera.position.distanceTo(toPos);

        this.flyTo = {
            t: 0,
            fromPos: this.camera.position.clone(),
            fromTarget: this.controls.target.clone(),
            toPos,
            toTarget: target,
            duration: FLY_DURATION_PRESET,
            arc: Math.min(140, dist * 0.14),    // arco proporcional a la distancia
        };
    }

    setFlareIntensity(factor: number): void {
        this.fieldBuilder?.setFlareIntensity(factor);
    }
    // -------------------- interno --------------------

    private resize(): void {
        const { clientWidth: w, clientHeight: h } = this.host;
        if (w === 0 || h === 0) return;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
    }

    private animate = (): void => {
        this.animationId = requestAnimationFrame(this.animate);
        const now = performance.now();
        const dt = Math.min(0.1, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;

        this.production?.update(dt);
        this.earth?.update(dt);
        this.explode.update(dt);
        this.fieldBuilder?.update(dt);
        if (this.flyTo) {
            this.flyTo.t += dt / this.flyTo.duration;
            const t = Math.min(1, this.flyTo.t);
            const e = t < 0.5
                ? 4 * t * t * t
                : 1 - Math.pow(-2 * t + 2, 3) / 2;

            this.camera.position.lerpVectors(this.flyTo.fromPos, this.flyTo.toPos, e);
            this.controls.target.lerpVectors(this.flyTo.fromTarget, this.flyTo.toTarget, e);
            const arc = this.flyTo.arc * Math.sin(t * Math.PI);
            this.camera.position.y += arc;
            this.camera.lookAt(this.controls.target);
            if (t >= 1) {
                this.camera.position.copy(this.flyTo.toPos);
                this.controls.target.copy(this.flyTo.toTarget);
                this.flyTo = null;
            }
        } else {
            this.controls.update();
        }

        this.renderer.render(this.scene, this.camera);

        // Labels: solo la parte hovered (prioridad) o pinned, cuando exploded
        const rect = this.host.getBoundingClientRect();
        const showAsset = this.selected && this.explode.isExploded(this.selected) ? this.selected : null;
        let activePartId: string | null = null;
        if (showAsset) {
            const hovered = this.explode.getHovered();
            const pinned = this.explode.getPinned();
            if (hovered && hovered.asset === showAsset) activePartId = hovered.partId;
            else if (pinned && pinned.asset === showAsset) activePartId = pinned.partId;
        }
        this.labels.update(
            this.camera,
            rect,
            showAsset,
            showAsset ? this.explode.explodeX(showAsset) : 0,
            activePartId,
        );
    };

    dispose(): void {
        if (this.animationId !== null) cancelAnimationFrame(this.animationId);
        window.removeEventListener('resize', this.resizeHandler);
        this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
        this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
        this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
        this.controls.dispose();
        this.production?.dispose();
        this.labels.dispose();
        this.panel.dispose();
        this.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
                obj.geometry.dispose();
                const m = obj.material;
                if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
                else m.dispose();
            }
        });
        this.renderer.dispose();
        this.host.removeChild(this.renderer.domElement);
    }
    /** Testing/e2e hook: true si hay una animación de cámara en curso */
    isFlying(): boolean {
        return this.flyTo !== null;
    }
}