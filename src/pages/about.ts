export function renderAbout(root: HTMLElement): void {
    root.innerHTML = `
    <main class="about-page">
      <header class="app-header">
        <div>
          <h1>Acerca de FS-0</h1>
          <p class="muted">Walking Skeleton — Geo Petro Litix AI SAS</p>
        </div>
        <a href="/app" class="btn-secondary">← Volver</a>
      </header>

      <section class="about-section">
        <h2>Licencia del producto</h2>
        <p>
          <strong>Proprietary / Commercial</strong> — titular:
          <strong>Geo Petro Litix AI SAS</strong>. Todos los derechos reservados.
        </p>
        <p class="muted">
          El software incluye componentes AGPL-3.0 (TDengine OSS, pgsty/silo).
          El código fuente correspondiente está disponible en los proyectos
          upstream listados más abajo.
        </p>
      </section>

      <section class="about-section">
        <h2>Atribución MIT — digital-oil-field</h2>
        <p>
          Este producto se basa en conceptos y código del proyecto
          <strong>digital-oil-field</strong>, distribuido bajo
          <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener">MIT License</a>.
        </p>
        <pre class="license-block">digital-oil-field
Copyright (c) digital-oil-field contributors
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
    </main>
  `;
}