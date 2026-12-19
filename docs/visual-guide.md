# DOF VII — Guía visual (FS-0.1)

**Producto:** DOF VII (Digital Oil Field)
**Titular:** Geo Petro Litix AI SAS
**Marca visual:** paleta y logo corporativos

---

## 1. Paleta de marca

Tokens heredados del `main.css` corporativo:

| Token | Hex | Uso |
|---|---|---|
| `--navy-1` | `#0d1b2a` | Fondo oscuro (tema dark), placa 3D |
| `--navy-2` | `#1b263b` | Grid / estructura secundaria |
| `--navy-3` | `#415a77` | Bordes, acero, texto secundario |
| `--gold` | `#e9c46a` | Acento primario, gas, crudo maduro |
| `--gold-light` | `#ffd966` | Hover dorado |
| `--orange` | `#f4a261` | Crudo joven, llama, agua de formación |
| `--teal` | `#16a085` | Acento positivo, agua inyectada |
| `--teal-soft` | `#e8f8f5` | Fondo de bloques positivos |
| `--bg` | `#f0f0f0` | Fondo claro (tema light) |
| `--text` | `#111` | Texto principal (light) |
| `--text-muted` | `#555` | Texto secundario |
| `--border` | `#d0d0d0` | Bordes (light) |
| **Alarma / danger** | `#c8442a` | Anomalía, fallo, tea |
| **Agua** | `#2f7fd0` | Del logo; agua en tanques, inyector |
| **Beacon ok** | `#2f9e64` | Pozo operando normal |
| **Beacon warning** | `#e9c46a` | Pozo con alerta |
| **Beacon failed** | `#c8442a` | Pozo caído |
| **Beacon fixed** | `#16a085` | Pozo con anomalía optimizada |

---

## 2. Tipografía

- **Sans-serif del sistema**: `system-ui, -apple-system, "Segoe UI", sans-serif`. Sin fuentes decorativas.
- **Monoespaciada** (para placa 3D, bloques de licencia y números): `ui-monospace, Menlo, monospace`.
- **Tracking amplio** (`letter-spacing: 0.14em`) solo para el nombre de marca en headers.

---

## 3. Logo

- **Archivo**: `public/logo-gpl.png` (PNG, fondo transparente recomendado).
- **Uso permitido**:
  - Header de `/login`, `/app`, `/about`, `/app/scene`: `height: 42px` (desktop) / `34px` (mobile).
  - Favicon: derivar del logo.
  - Placa 3D (sprite dentro del EarthBlock): texto `GEO PETRO LITIX · DOF VII`.
- **Uso prohibido**: rotar, recolorear, deformar, superponer sobre fondos sin contraste.

---

## 4. Escena 3D

### Colores por elemento

| Elemento | Light | Dark |
|---|---|---|
| Background | `#f0f0f0` (`--bg`) | `#0d1b2a` (`--navy-1`) |
| Grid / bordes técnicos | `#415a77` op. 0.55 | `#50535c` op. 0.55 |
| Steel (estructura) | `#eceae4` | `#d7d5ce` |
| Yacimiento (crudo) | `#c06a14` | `#c06a14` (uDark = 1.15×) |
| Yacimiento (frente de agua) | `#2f7fd0` | `#2f7fd0` |
| Crudo en tanques | `#6b3a10` | `#6b3a10` |
| Agua en tanques | `#2f7fd0` | `#2f7fd0` |
| Cable plano ESP | `#222326` | `#222326` |
| Llama de tea | shader (naranja/amarillo) | shader |

### Materiales PBR

Todos los materiales usan `MeshStandardMaterial` con `roughness: 0.4–0.95`, `metalness: 0.05–0.6` y `EdgesGeometry` (30°) con `LineBasicMaterial` color `#415a77` / `#50535c` (según tema) op. 0.55 para los bordes técnicos.

### Iluminación

- `HemisphereLight` (0xffffff, 0xbfb9ad) — 0.75 light / 0.55 dark
- `DirectionalLight` sun (-260, 420, 220) con `castShadow` y `PCFSoftShadowMap` 2048² — 0.85 light / 0.7 dark
- `DirectionalLight` fill (300, 120, -200) — 0.25
- Shadows: **solo en la capa `soil` (top)**. Las capas translúcidas en xray no reciben sombras.

---

## 5. Modelo físico del piloto

- **Duración**: 15 años.
- **Water cut**: 30% → ~90% (campos maduros colombianos).
- **GOR**: ~600 scf/bbl.
- **Declinación anual**: 12%/año (Arps exponencial).
- **Pozos**: Bochica (gas lift), Chibchacum (ESP con anomalía), Bachué / Chiminigagua / Nencatacoa (beam pump), Chía (inyector).

---

## 6. Estado del pozo (beacons 3D)

| Estado | Color | Animación |
|---|---|---|
| `ok` | `#2f9e64` | estático |
| `warning` | `#e9c46a` | pulsante (scale 1 ± 0.28) + halo ámbar |
| `failed` | `#c8442a` | pulsante + halo rojo |
| `fixed` | `#16a085` | estático |

---

## 7. Tema light / dark

- Toggle en `/app/scene` (botón "Tema oscuro" con `aria-pressed`).
- Se aplica mediante `document.documentElement.setAttribute('data-theme', 'dark' | 'light')`.
- Default al entrar: light.
- Al salir de la escena (`beforeunload`): remove `data-theme` (vuelve a default).
- Los paneles usan CSS variables `--theme-*` que responden al atributo.

---

## 8. Convenciones del código

- `erasableSyntaxOnly: true` en TS → **no parameter properties** en constructores.
- `npm run typecheck` / `pnpm exec tsc --noEmit` limpio antes de cada commit.
- Bundle budget CA-FS-G12: `index-*.js` ≤ 200 KB gzip, `scene-*.js` ≤ 800 KB gzip. Medido en CI.
- Los assets del 3D se construyen desde el **catálogo YAML** (`src/catalog/`), no desde datos hardcoded. Añadir un `.yml` → aparece automáticamente (CA-FS-V14).
