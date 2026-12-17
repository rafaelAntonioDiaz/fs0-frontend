import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ProductionAnimation } from './ProductionAnimation';
import { WellboreLayer } from './WellboreLayer';
import { EarthBlock } from './EarthBlock';
import { FieldBuilder } from './FieldBuilder';
import { catalogToSceneData } from './catalogSceneData';
import type { AnimationMode, ColorMode } from './ProductionAnimation';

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

    constructor(host: HTMLElement) {
        this.host = host;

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

        // Luces
        const hemi = new THREE.HemisphereLight(0xffffff, 0xbfb9ad, 0.75);
        this.scene.add(hemi);
        const sun = new THREE.DirectionalLight(0xffffff, 0.85);
        sun.position.set(-260, 420, 220);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.camera.left   = -320;
        sun.shadow.camera.right  =  320;
        sun.shadow.camera.top    =  260;
        sun.shadow.camera.bottom = -260;
        sun.shadow.camera.near   =   50;
        sun.shadow.camera.far    = 1200;
        sun.shadow.bias = -0.0006;
        this.scene.add(sun);
        const fill = new THREE.DirectionalLight(0xffffff, 0.25);
        fill.position.set(300, 120, -200);
        this.scene.add(fill);

        // Bloque de tierra + yacimiento con shader
        this.earth = new EarthBlock();
        this.scene.add(this.earth);

        // Superficie: pozos del catálogo (beam pump, ESP, gas lift, inyector) + facilidades + pipelines
        this.scene.add(new FieldBuilder());

        // Wellbores en el subsuelo
        this.scene.add(new WellboreLayer());

        // Animación de producción (partículas) desde el layout del catálogo
        const sceneData = catalogToSceneData();
        this.production = new ProductionAnimation(sceneData, undefined);
        this.scene.add(this.production);

        this.resizeHandler = () => this.resize();
        window.addEventListener('resize', this.resizeHandler);
        this.resize();

        this.lastFrameTime = performance.now();
        this.animate();
    }

    // -------------------- API pública --------------------

    setAnimationSpeed(speed: number): void { this.production?.setSpeed(speed); }
    setAnimationMode(mode: AnimationMode): void { this.production?.setMode(mode); }
    setColorMode(mode: ColorMode): void { this.production?.setColorMode(mode); }
    setYear(year: number): void { this.earth?.setYear(year); }
    setXray(on: boolean): void { this.earth?.setXray(on); }

    setTheme(dark: boolean): void {
        this.earth?.setTheme(dark);
        this.scene.background = new THREE.Color(dark ? 0x0d1b2a : 0xf0f0f0);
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
                const m = obj.material;
                if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
                else m.dispose();
            }
        });
        this.renderer.dispose();
        this.host.removeChild(this.renderer.domElement);
    }
}