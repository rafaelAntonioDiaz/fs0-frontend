# DOF VII — Manual QA Checklist (FS-0.1)

Validación visual interna antes de presentar a la industria.
Tiempo estimado: 15–20 min.

---

## Setup

- [ ] Backend: `./gradlew bootRun` en `~/Escritorio/IdeaProjects/fs0-backend`.
- [ ] Frontend: `pnpm dev` en `~/Escritorio/IdeaProjects/fs0-frontend`.
- [ ] TDengine healthy: `docker inspect -f '{{.State.Health.Status}}' fs0-tdengine` → `healthy`.
- [ ] Postgres, Redis, Silo healthy.
- [ ] Navegador en incógnito, zoom 100%.

---

## 1. Branding

- [ ] `/login` muestra el logo GPL arriba con "GEO PETRO LITIX · DOF VII · Digital Oil Field".
- [ ] `/login` → Entrar con admin@fs0.local / admin123 → redirige a `/app`.
- [ ] `/app` muestra el logo GPL en header (junto a "Activos").
- [ ] `/app` → botón "Acerca de" → `/about` con logo GPL.
- [ ] `/about` muestra: DOF VII, Geo Petro Litix AI SAS, atribución MIT con link al repo, tabla de componentes.
- [ ] `/app/scene` muestra el logo GPL en header (junto al nombre del activo).

---

## 2. Escena 3D — Vista "Campo"

- [ ] El bloque de tierra se ve con 6 capas (beige arriba, grises intermedios, ámbar el reservorio).
- [ ] Cutaway en la esquina +X, +Z.
- [ ] Plinth de concreto con placa "GEO PETRO LITIX · DOF VII".
- [ ] **5 pozos** con equipos visibles:
  - Bachué (beam pump con poste Sampson + balancín + cabeza de caballo).
  - Chiminigagua (beam pump).
  - Nencatacoa (beam pump).
  - Bochica (gas lift, línea de gas entrando de izquierda).
  - Chibchacum (ESP, wellhead + VSD gris).
  - Chía (inyector, bomba azul horizontal + skid).
- [ ] **5 beacons verdes** flotando sobre los pozos productores.
- [ ] **7 facilidades** visibles: manifold, separador, 3 tanques de crudo, tanque de agua, tea con llama naranja, sala de control con paneles solares, compresor.
- [ ] Flowlines conectando pozos → manifold → separator → tanques/agua/tea.
- [ ] Partículas de flujo animadas en las flowlines (verde sobre pipeline oil).

---

## 3. Yacimiento y shader

- [ ] Slider de año de 0 → 15.
- [ ] A año 0: el reservorio es ámbar (crudo).
- [ ] Al mover a año 5: aparece burbuja azul claro desde el inyector Chía (frente de agua).
- [ ] Al llegar a año 10: la burbuja se extiende sobre varios pozos.
- [ ] El borde del frente tiene ruido orgánico (no un círculo perfecto).
- [ ] Al año 15: casi todo el reservorio está barrido.
- [ ] Click "X-ray" (ON) → capas intermedias translúcidas.
- [ ] Click "X-ray" (OFF) → capas opacas.
- [ ] En xray: **no** se ven sombras proyectadas en las capas intermedias (solo en el soil superior).

---

## 4. Wellbores y trayectorias

- [ ] Con xray ON, se ven los 5 wellbores (tubos grises) bajando de cada pozo.
- [ ] Los wellbores de beam pumps (Bachué, Chiminigagua, Nencatacoa) salen **bajo la barra lisa** (extremo derecho del pad), no del centro.
- [ ] Los wellbores tienen curva (vertical → kick-off → horizontal hacia el manifold).
- [ ] El wellbore de Chibchacum tiene el cable plano (negro, paralelo).
- [ ] Partículas de subsuelo (hélice verde) bajan por la curva.

---

## 5. HUD y modelo físico

- [ ] HUD arriba a la izquierda con 4 chips: Oil, Gas, Water cut, Injection.
- [ ] Al año 0: Oil ≈ 3.710, WC ≈ 30 %, Gas ≈ 2,23 MMscf/d, Inj ≈ 5.540.
- [ ] Slider a año 5 → Oil ≈ 2.934 (baja), WC sube.
- [ ] Slider a año 10 → Oil ≈ 734 (Chibchacum caído sin optimizar).
- [ ] Slider a año 15 → Oil baja aún más.
- [ ] Chart SVG en panel derecho muestra 2 curvas: aceite (naranja) + water cut (azul punteado).
- [ ] Cursor dorado vertical se mueve con el año.

---

## 6. Narrativa AI

- [ ] Al inicio (año 0, sin selección): "Campo · operación normal".
- [ ] Al año 10, sin selección: "Campo · 1 pozo(s) caído(s)" con "Chibchacum".
- [ ] Click en Chibchacum (año 10) → narrativa cambia a "Chibchacum · falla predicha" con vibración.
- [ ] Click "Aplicar optimización IA":
  - Botón cambia a "Quitar optimización IA" (verde).
  - Oil sube de 734 → ~1.200.
  - Chart añade curva verde.
  - Narrativa: "Campo · optimización activa" o "Chibchacum · optimizado".
  - Beacon de Chibchacum cambia a **teal**.
- [ ] Click "Quitar optimización IA" → todo vuelve al estado base.

---

## 7. Beacons + halos + flowlines

- [ ] Año 0: 5 beacons verdes (no pulsan), sin halos.
- [ ] Año 7: beacon de Chibchacum **ámbar pulsante** + halo ámbar.
- [ ] Año 10: beacon de Chibchacum **rojo pulsante** + halo rojo.
- [ ] Flowline de Chibchacum casi invisible (0.08 opacidad, gris).
- [ ] Otros beacons a año 10: algunos ámbar (water cut > 70 %).
- [ ] Al optimizar (año 10): Chibchacum beacon teal, halo desaparece, flowline reaparece verde.
- [ ] Partículas del activo: más lentas a año 15 que a año 0.

---

## 8. Take apart + labels

- [ ] Click en Sala de control → panel derecho con 7 partes + "Take apart".
- [ ] Click "Take apart" → partes se separan suavemente (~0.6 s).
- [ ] **Hover** sobre "Server racks · edge AI" en el panel → **un solo label** aparece sobre la parte (arriba de ella).
- [ ] **Hover** sobre otra parte → el label se mueve a la nueva.
- [ ] **Click** sobre una parte → la parte queda pinned (label + highlight púrpura persistentes).
- [ ] Interior visible: racks con LEDs verdes, consolas SCADA con pantallas azules, paneles solares, torre, antena satelital.
- [ ] "Put together" → partes vuelven, labels desaparecen.
- [ ] Click fuera del canvas → panel se cierra, deselect.

---

## 9. Camera presets + flyTo

- [ ] 4 botones "Vistas": Campo, Subsuelo, Facilidades, Pozo · Chibchacum.
- [ ] Click "Campo" → cámara vuela suave (2 s, easeInOutCubic, con arco).
- [ ] Click "Subsuelo" → vuela abajo con arco.
- [ ] Click "Facilidades" → vuela al clúster.
- [ ] Click "Pozo · Chibchacum" → vuela al pozo.
- [ ] Drag durante el vuelo → cancela el flyTo (no vuelve a su destino).
- [ ] Click en un pozo en la escena → cámara vuela suave al pozo centrándolo.

---

## 10. Tema light/dark

- [ ] Al entrar a `/app/scene`: fondo claro `#f0f0f0`.
- [ ] Click "Tema oscuro": fondo `#0d1b2a`, paneles (asset-panel, HUD, narrative, chart SVG, part-label) todos oscuros.
- [ ] Yacimiento más luminoso en dark (uDark=1).
- [ ] Click otra vez: vuelve a light.
- [ ] Salir a `/app` → tema resetea a light.

---

## 11. Play / Pausa

- [ ] Click "▶ Play" → año avanza solo (~0.5 años/segundo → 30 s para 0 → 15).
- [ ] Botón cambia a "⏸ Pausa".
- [ ] Al llegar a 15 se pausa automáticamente.
- [ ] Arrastrar slider durante Play → pausa automáticamente.
- [ ] Click "⏸ Pausa" → se detiene en el año actual.

---

## 12. Fallback 2D

- [ ] En un navegador sin WebGL (Firefox con `webgl.disabled=true` en `about:config`), `/app/scene` muestra mapa 2D con los 10 nodos (5 pozos + 5 facilidades de FS-0, no los nuevos) + líneas.
- [ ] "Vista 2D (sin WebGL)" visible arriba a la izquierda.
- [ ] El panel uPlot sigue funcionando.

---

## 13. Live TDengine

- [ ] En Network, cada 5 s hay un GET a `/api/visualization/frames`.
- [ ] El panel uPlot muestra la serie de los últimos 30 días de TDengine.
- [ ] Si se detiene TDengine (`docker stop fs0-tdengine`): en ≤ 30 s aparece el **banner naranja "Datos desactualizados — reconectando…"**.
- [ ] Con TDengine caído: HUD y Chart SVG siguen funcionando (modelo físico en frontend).
- [ ] Al restaurar TDengine (`docker start fs0-tdengine`): banner desaparece en ≤ 30 s.

---

## 14. Build + bundle

- [ ] `pnpm exec tsc --noEmit` limpio.
- [ ] `pnpm build` verde.
- [ ] `index-*.js` gzip ≤ 200 KB.
- [ ] `scene-*.js` gzip ≤ 800 KB.
- [ ] `arrow-*.js` separado (lazy).

---

## 15. Tests

- [ ] `pnpm vitest run src/catalog/catalog.test.ts` → **13 passed**.
- [ ] `SKIP_DOCKER_TESTS=1 pnpm exec playwright test --project=main --workers=2` → **22 passed**.
- [ ] `pnpm exec playwright test --project=chaos --workers=1` → **2 passed** (si Docker disponible).

---

## Firma

- Revisado por: _____________________  Fecha: ___________
- Aprobado por: _____________________  Fecha: ___________
- Versión del build: FS-0.1 · MVP Visual Comercial