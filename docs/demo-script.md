# DOF VII — Script del video demo (90 segundos)

**Duración objetivo:** 90 s
**Resolución recomendada:** 1920×1080
**Herramienta:** OBS Studio / Loom / Screen Studio

---

## Preparación

Antes de grabar:

1. `bootRun` arriba (backend).
2. `pnpm dev` arriba (frontend en `:5173`).
3. TDengine healthy (`docker inspect -f '{{.State.Health.Status}}' fs0-tdengine` → `healthy`).
4. Navegador en **modo incógnito** (sesión limpia).
5. Zoom del navegador al 100 %.
6. Extensión de "hide bookmarks bar" activa (o F11 fullscreen).

---

## Guion (90 s)

### 0:00 – 0:05 · Intro (5 s)
- **Pantalla:** página `/login`.
- **Acción:** ver el logo GPL arriba con "GEO PETRO LITIX · DOF VII · Digital Oil Field".
- **Voz:** *"Bienvenidos a DOF VII — el gemelo digital de activos petroleros de Geo Petro Litix AI."*

### 0:05 – 0:12 · Login (7 s)
- **Acción:** click en Entrar (credenciales ya precargadas).
- **Pantalla:** salto a `/app`.
- **Voz:** *"Acceso con credenciales demo. La sesión se cifra con JWT RS256."*

### 0:12 – 0:20 · Selección de activo (8 s)
- **Pantalla:** `/app` con la tarjeta "ACTIVO-PILOTO-01" (offshore → ahora el piloto visual es onshore; ok como activo demo).
- **Acción:** click en "Abrir escena".
- **Voz:** *"Un activo. Un gemelo digital completo."*

### 0:20 – 0:35 · Escena 3D — activo en acción (15 s)
- **Pantalla:** `/app/scene`, vista "Campo".
- **Lo que se ve:**
  - Bloque de tierra con 6 capas geológicas en cutaway.
  - 6 pozos (Bachué, Bochica, Chibchacum, Chía, Chiminigagua, Nencatacoa) con sus equipos de superficie.
  - 7 facilidades (manifold, separador, 3 tanques, tea, sala de control, compresor).
  - Flowlines con partículas en movimiento.
  - 5 beacons verdes flotando sobre los pozos activos.
- **Voz:** *"El activo completo, onshore, con seis pozos productores y un inyector. Cada equipo está modelado con sus partes reales — desde el poste Sampson del bombeo mecánico hasta el cable plano del ESP. Todos los flujos son visibles."*

### 0:35 – 0:50 · Yacimiento y frente de agua (15 s)
- **Acción:** click en la vista **"Subsuelo"**.
- **Lo que se ve:**
  - La cámara vuela suave hacia el bloque geológico.
  - Modo x-ray: las capas intermedias se vuelven translúcidas.
  - El reservorio muestra el shader ámbar (crudo).
  - Cursor del slider de año: **mover de 0 → 10** con Play o arrastrando.
  - El frente de agua (azul claro) avanza desde el inyector Chía hacia los productores.
  - Los beacons de los pozos cambian: verde → ámbar (Chibchacum).
- **Voz:** *"El modelo físico simula quince años de producción: declinación de Arps, water cut de 30 a 90 %, soporte de presión por inyección, y el frente de agua real avanzando por el reservorio. Este es el corazón del gemelo digital — no una animación decorativa, sino el modelo ejecutándose."*

### 0:50 – 1:05 · Narrativa AI y optimización (15 s)
- **Acción:** con el año en 10, **click en Chibchacum** (beacon rojo pulsante).
- **Lo que se ve:**
  - La cámara vuela suave al pozo.
  - Aparece la tarjeta del pozo en el panel derecho.
  - Narrativa: *"Chibchacum · falla predicha. Vibración 0.34 in/s y motor a 88°C. Falla de cojinete en ≈ 0 años."*
- **Acción:** click en **"Aplicar optimización IA"**.
- **Lo que se ve:**
  - El beacon cambia a **teal** (verde azulado).
  - El halo desaparece.
  - El HUD: aceite sube de 734 a 1.200 bbl/d.
  - El chart SVG añade la curva verde optimizada.
  - Narrativa: *"Campo · optimización activa."*
- **Voz:** *"El motor de IA detecta la anomalía antes de que ocurra. Un click, y la optimización rebalancea los chokes hacia los pozos de bajo water cut, reduce la frecuencia del VSD en Chibchacum, y evita un cierre no programado. Los miles de dólares al mes que se ahorran están ahí, visibles."*

### 1:05 – 1:15 · Vista explotada — "Take apart" (10 s)
- **Acción:** con Chibchacum seleccionado, click en **"Take apart"**.
- **Lo que se ve:**
  - Las 12 partes del ESP se separan con spring physics (~0.6 s).
  - Hover en la lista de partes: **un solo label** aparece sobre la parte correspondiente.
  - Hover en "Cable plano de potencia": label flotante + highlight púrpura.
  - Descripción: *"Cable trifásico plano que lleva la energía desde el VSD en superficie hasta el motor en el fondo."*
- **Voz:** *"Cada equipo se puede desmontar pieza por pieza. Doce partes del ESP, once del bombeo mecánico, nueve del separador. Cada una explicada. El operador no ve una caja negra — ve cómo funciona por dentro."*

### 1:15 – 1:25 · Vista facilidades (10 s)
- **Acción:** click en "Put together", luego click en la vista **"Facilidades"**.
- **Lo que se ve:**
  - Cámara vuela suave al clúster de proceso.
  - Los 7 tipos de facilidad: manifold, separador, tanques, tea con llama procedural, sala de control con racks + paneles solares, compresor.
- **Voz:** *"Toda la cadena de proceso: recolección, separación trifásica, almacenamiento, quema de gas, sala de control con edge AI. La llama de la tea responde al caudal de gas."*

### 1:25 – 1:30 · Cierre (5 s)
- **Acción:** click en **"Acerca de"** (header) → `/about`.
- **Lo que se ve:**
  - Logo GPL + "Acerca de DOF VII" + texto de producto.
  - Licencia Proprietary / Commercial — Geo Petro Litix AI SAS.
  - Atribución MIT digital-oil-field.
- **Voz:** *"DOF VII. La operación petrolera, hecha visible."*

---

## Checklist de grabación

- [ ] Backend arriba + TDengine healthy.
- [ ] Navegador en incógnito, sin bookmarks.
- [ ] Grabación 1920×1080 a 30fps.
- [ ] Voz en off grabada por separado (mejor calidad) o live.
- [ ] Cortar silencios de más de 0.5 s.
- [ ] Duración final 90 s ± 10 s.
- [ ] Exportar MP4 H.264 1080p.
- [ ] Miniatura: screenshot de la escena 3D en vista "Campo".

---

## Variantes

- **Versión 30 s** (para LinkedIn): comprimir a intro 5s → escena 10s → yacimiento 8s → optimización 5s → cierre 2s.
- **Versión 3 min** (para pitch presencial): añadir sección de "antes/después" del take apart, y demo del HUD interactivo.