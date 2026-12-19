import * as THREE from 'three';

export interface FlareFlameHandle {
    mesh: THREE.Mesh;
    setIntensity: (v: number) => void;   // 0..1.5 (escala del tamaño)
    update: (t: number) => void;
}

export function createFlareFlame(): FlareFlameHandle {
    const uniforms = {
        uTime: { value: 0 },
        uSize: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
      varying vec2 vUv;
      uniform float uSize;
      void main() {
        vUv = uv;
        // PlaneGeometry: x ∈ [-w/2, w/2], y ∈ [0, h] (después de translate)
        vec3 p = position;
        p.y *= uSize;
        p.x *= 0.6 + 0.4 * uSize;
        // Billboard: anclar en el origen del modelo, offset en view space
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += p.xy;
        gl_Position = projectionMatrix * mv;
      }
    `,
        fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uSize;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }

      void main() {
        vec2 u = vUv;
        float y = u.y;                    // 0 = base, 1 = punta
        float x = (u.x - 0.5) * 2.0;      // -1..1

        // Ancho: ancho en la base, agudo en la punta
        float w = (1.0 - y) * (0.55 + 0.45 * sin(y * 3.1416)) * 0.9;

        // Ruido animado para el flameo
        float n = noise(vec2(x * 3.0, y * 5.0 - uTime * 3.0)) * 0.6
                + noise(vec2(x * 7.0, y * 11.0 - uTime * 5.0)) * 0.4;

        // Distancia al eje del cono (con desplazamiento sinusoidal)
        float d = abs(x + sin(y * 4.0 + uTime * 2.0) * 0.12 * y) / max(w, 0.01)
                + (n - 0.5) * 0.9;

        // Cuerpo
        float body = (1.0 - smoothstep(0.55, 1.0, d))
                   * smoothstep(0.0, 0.05, y)
                   * (1.0 - smoothstep(0.65, 1.0, y + (n - 0.5) * 0.3));

        // Núcleo caliente
        float core = (1.0 - smoothstep(0.0, 0.45, d))
                   * (1.0 - smoothstep(0.05, 0.45, y));

        vec3 c = mix(vec3(0.95, 0.35, 0.05), vec3(1.0, 0.75, 0.2), body * 0.6);
        c = mix(c, vec3(1.0, 0.95, 0.75), core);

        gl_FragColor = vec4(c, clamp(body * 1.1 + core, 0.0, 1.0));
      }
    `,
    });

    // PlaneGeometry 30×60 con base en y=0 (translate)
    const geo = new THREE.PlaneGeometry(30, 60);
    geo.translate(0, 30, 0);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 10;

    return {
        mesh,
        setIntensity: (v: number) => { uniforms.uSize.value = v; },
        update: (t: number) => { uniforms.uTime.value = t; },
    };
}