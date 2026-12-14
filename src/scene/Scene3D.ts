import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SurfaceLayer } from './SurfaceLayer';
import { ProductionAnimation } from './ProductionAnimation';
import type { SceneData } from './types';
import type { AnimationMode, ColorMode } from './ProductionAnimation';
import { WellboreLayer } from './WellboreLayer';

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

    constructor(host: HTMLElement, data: SceneData,
                rates?: Map<string, { oil: number; gas: number; water: number }>) {
        this.host = host;
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor(0x0f1419);
        host.appendChild(this.renderer.domElement);

        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x0f1419, 200, 600);

        this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
        this.camera.position.set(80, 80, 80);

        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.target.set(25, 5, 12);
        this.controls.update();

        this.scene.add(new THREE.AmbientLight(0xffffff, 0.6));
        const dir = new THREE.DirectionalLight(0xffffff, 1.2);
        dir.position.set(100, 150, 80);
        this.scene.add(dir);

        this.scene.add(new SurfaceLayer(data));
        this.scene.add(new WellboreLayer(data));
        this.production = new ProductionAnimation(data, rates);
        this.scene.add(this.production);

        this.resizeHandler = () => this.resize();
        window.addEventListener('resize', this.resizeHandler);
        this.resize();

        this.lastFrameTime = performance.now();
        this.animate();
    }

    setAnimationSpeed(speed: number): void {
        this.production?.setSpeed(speed);
    }

    setAnimationMode(mode: AnimationMode): void {
        this.production?.setMode(mode);
    }

    setColorMode(mode: ColorMode): void {
        this.production?.setColorMode(mode);
    }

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
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    };

    dispose(): void {
        if (this.animationId !== null) cancelAnimationFrame(this.animationId);
        window.removeEventListener('resize', this.resizeHandler);
        this.controls.dispose();
        this.production?.dispose();
        this.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
                obj.geometry.dispose();
                const mat = obj.material;
                if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
                else mat.dispose();
            }
        });
        this.renderer.dispose();
        this.host.removeChild(this.renderer.domElement);
    }
}