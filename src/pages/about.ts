export function renderAbout(root: HTMLElement): void {
    root.innerHTML = `
    <main class="about-page">
      <header class="app-header">
        <div class="app-header-brand">
          <img src="/logo-gpl.png" alt="Geo Petro Litix AI" class="brand-logo" />
          <div>
            <h1>Acerca de DOF VII</h1>
            <p class="muted">FS-0.1 · MVP Visual Comercial · Geo Petro Litix AI SAS</p>
          </div>
        </div>
        <a href="/app" class="btn-secondary">← Volver</a>
      </header>

      <section class="about-section">
        <h2>Producto</h2>
        <p>
          <strong>DOF VII</strong> — Digital Oil Field — es una plataforma de gemelo digital
          para activos petroleros, desarrollada por <strong>Geo Petro Litix AI SAS</strong>.
          FS-0.1 entrega la escena 3D onshore de nivel comercial con:
        </p>
        <ul class="about-list">
          <li>Bloque de tierra con 6 capas geológicas y yacimiento con frente de agua animado (shader GLSL).</li>
          <li>6 pozos con equipos de superficie e internos: bombeo mecánico (11 partes), ESP con cable plano (12), gas lift (6), inyector (4).</li>
          <li>7 facilidades de proceso: manifold, separador trifásico, tanques de crudo y agua, tea, sala de control y edge AI, compresor.</li>
          <li>Vista explotada por partes (spring physics), etiquetas contextuales y cámara con 4 presets.</li>
          <li>Modelo físico a 15 años: declinación, water cut, GOR, soporte de presión, anomalía de ESP y optimización IA.</li>
          <li>Narrativa AI contextual, chart SVG base vs optimizado, HUD con 4 KPIs.</li>
        </ul>
      </section>

      <section class="about-section">
        <h2>Licencia</h2>
        <p>
          <strong>Proprietary / Commercial</strong> — titular:
          <strong>Geo Petro Litix AI SAS</strong>. Todos los derechos reservados.
        </p>
        <p class="muted">
          El software incluye componentes AGPL-3.0 (TDengine OSS, pgsty/silo).
          El código fuente correspondiente está disponible en los proyectos upstream listados más abajo.
        </p>
      </section>

      <section class="about-section">
        <h2>Atribución MIT — digital-oil-field</h2>
        <p>
          La dirección artística y varias técnicas visuales de DOF VII (shader de yacimiento,
          vista explotada por partes, modelo físico con anomalía de ESP, cámara flyTo) se inspiran
          en el proyecto open source <strong>digital-oil-field</strong> de Matin Shahin, distribuido
          bajo <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener">MIT License</a>.
        </p>
        <pre class="license-block">digital-oil-field
Copyright (c) Matin Shahin
Licensed under the MIT License

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.</pre>
        <p class="muted">
          Referencia: <a href="https://github.com/MatinShahin/digital-oil-field" target="_blank" rel="noopener">github.com/MatinShahin/digital-oil-field</a>
        </p>
      </section>

      <section class="about-section">
        <h2>Componentes de terceros</h2>
        <table class="about-table">
          <thead>
            <tr><th>Componente</th><th>Versión</th><th>Licencia</th></tr>
          </thead>
          <tbody>
            <tr><td>Three.js</td><td>0.187.0</td><td>MIT</td></tr>
            <tr><td>uPlot</td><td>1.6.32</td><td>MIT</td></tr>
            <tr><td>Apache Arrow (JS)</td><td>21.2.0</td><td>Apache-2.0</td></tr>
            <tr><td>YAML (eemeli/yaml)</td><td>2.x</td><td>ISC</td></tr>
            <tr><td>Vite</td><td>8.4.2</td><td>MIT</td></tr>
            <tr><td>Spring Boot</td><td>4.2.0</td><td>Apache-2.0</td></tr>
            <tr><td>TDengine OSS</td><td>3.4.3.9</td><td>AGPL-3.0</td></tr>
            <tr><td>pgsty/silo</td><td>latest</td><td>AGPL-3.0</td></tr>
            <tr><td>PostgreSQL</td><td>16</td><td>PostgreSQL License</td></tr>
            <tr><td>Redis</td><td>7</td><td>BSD-3-Clause</td></tr>
          </tbody>
        </table>
        <p class="muted">
          El texto completo de las licencias está en los archivos
          <code>NOTICE</code> y <code>LICENSE</code> del repositorio.
        </p>
      </section>

      <section class="about-section">
        <h2>Contacto</h2>
        <p>
          <strong>Geo Petro Litix AI SAS</strong><br/>
          Digital Oil Field Division<br/>
          Contacto comercial disponible en el sitio web corporativo.
        </p>
      </section>
    </main>
  `;
}