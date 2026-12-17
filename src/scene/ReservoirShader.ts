import * as THREE from 'three';

export interface ReservoirUniforms {
    // Index signature requerida por THREE.ShaderMaterialParameters.uniforms
    [key: string]: THREE.IUniform;
    uTime:        { value: number };
    uFront:       { value: number };
    uDrain:       { value: number };
    uInj:         { value: THREE.Vector2 };
    uP:           { value: THREE.Vector2[] };
    uDark:        { value: number };
    uOilColor:    { value: THREE.Color };
    uWaterColor:  { value: THREE.Color };
    uSweptColor:  { value: THREE.Color };
}

export function createReservoirMaterial(): {
    material: THREE.ShaderMaterial;
    uniforms: ReservoirUniforms;
} {
    const uniforms: ReservoirUniforms = {
        uTime:       { value: 0 },
        uFront:      { value: 0 },
        uDrain:      { value: 0 },
        uInj:        { value: new THREE.Vector2(170, 60) },
        uP:          { value: [
                new THREE.Vector2(40, -70),
                new THREE.Vector2(150, -105),
                new THREE.Vector2(-10, 20),
                new THREE.Vector2(110, -20),
                new THREE.Vector2(30, 100),
            ] },
        uDark:       { value: 0 },
        uOilColor:   { value: new THREE.Color(0xc06a14) },
        uWaterColor: { value: new THREE.Color(0x2f7fd0) },
        uSweptColor: { value: new THREE.Color(0x6ec2ea) },
    };

    const material = new THREE.ShaderMaterial({
        uniforms,
        // Nota: en Three.js r163+ WebGL2 es el único backend. dFdx/dFdy son
        // core en GLSL ES 3.00, no requieren extensión. El campo
        // `extensions.derivatives` fue removido del tipo.
        vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
        fragmentShader: `
      varying vec3 vW;

      uniform float uTime;
      uniform float uFront;
      uniform float uDrain;
      uniform vec2  uInj;
      uniform vec2  uP[5];
      uniform float uDark;
      uniform vec3  uOilColor;
      uniform vec3  uWaterColor;
      uniform vec3  uSweptColor;

      // Ruido fractal determinista (fbm) para el borde del frente
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i),               hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)),  hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        return 0.5 * noise(p) + 0.25 * noise(p * 2.1) + 0.125 * noise(p * 4.3);
      }

      void main() {
        vec2 p = vW.xz;

        // Frente radial desde el inyector
        float d = length(p - uInj);
        float wob = (fbm(p * 0.03 + vec2(3.0, 1.0)) - 0.5) * 55.0;
        float front = 1.0 - smoothstep(uFront - 10.0, uFront + 6.0, d + wob);

        // Radio de drenaje alrededor de cada productor
        float drain = 0.0;
        for (int i = 0; i < 5; i++) {
          float r = length(p - uP[i]);
          drain = max(drain, 1.0 - smoothstep(0.0, uDrain, r));
        }

        // Paleta de aceite: dos tonos según saturación local (fbm)
        float g = fbm(p * 0.08 + vW.y * 0.05);
        vec3 richOil  = vec3(0.42, 0.22, 0.05);    // más oscuro, más rico
        vec3 lightOil = uOilColor;
        vec3 c = mix(richOil, lightOil, g * 0.6 + drain * 0.55);
        c = mix(c, vec3(0.86, 0.64, 0.33), drain * 0.35);

        // Frente de agua: invierte el color dentro de la burbuja
        c = mix(c, mix(uWaterColor, uSweptColor, g), front);

        // Borde luminoso del frente
        float edge = exp(-pow((d + wob - uFront) / 5.0, 2.0)) * step(1.0, uFront);
        c = mix(c, vec3(0.75, 0.9, 1.0), edge * 0.7);

        // Poro
        float pores = step(0.86, hash(floor(vW.xz * 0.9) + floor(vW.y * 0.9)));
        c *= 1.0 - pores * 0.12;

        // Ajuste de brillo según tema (uDark=1 → modo oscuro, un poco más brillante)
        c *= mix(1.0, 1.15, uDark);

        // Ligera iluminación direccional por normal de pantalla
        float light = 0.82 + 0.18 * clamp(
          normalize(cross(dFdx(vW), dFdy(vW))).y * 0.5 + 0.5, 0.0, 1.0);

        gl_FragColor = vec4(c * light, 1.0);
      }
    `,
    });

    return { material, uniforms };
}