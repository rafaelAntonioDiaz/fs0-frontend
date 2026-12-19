import { api, ApiError } from '../api/client';
import { requireAuth } from '../auth/auth';
import { setSelectedAsset, getSelectedAsset } from '../state/asset';

export async function renderApp(root: HTMLElement): Promise<void> {
    const auth = requireAuth();

    root.innerHTML = `
    <main class="app-page">
      <header class="app-header">
        <div class="app-header-brand">
          <img src="/logo-gpl.png" alt="Geo Petro Litix" class="brand-logo" />
          <div>
            <h1>Activos</h1>
            <p class="muted">Sesión: ${auth.email}</p>
          </div>
        </div>
        <div class="app-header-actions">
          <a href="/about" class="btn-secondary">Acerca de</a>
          <button id="logout" class="btn-secondary">Cerrar sesión</button>
        </div>
      </header>
      <section id="assets-section">
        <p class="muted">Cargando activos…</p>
      </section>
    </main>
  `;

    root.querySelector<HTMLButtonElement>('#logout')!.addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = '/login';
    });

    const section = root.querySelector<HTMLElement>('#assets-section')!;

    try {
        const assets = await api.getAssets(auth.tenantId);
        if (assets.length === 0) {
            section.innerHTML = `<p class="muted">No hay activos disponibles.</p>`;
            return;
        }

        const selected = getSelectedAsset();
        section.innerHTML = `
      <ul class="asset-list">
        ${assets
            .map(
                (a) => `
          <li class="asset-card${selected?.id === a.id ? ' selected' : ''}" data-asset-id="${a.id}">
            <h2>${a.name}</h2>
            <p class="muted">${a.type} · ${a.location}</p>
            <dl>
              <dt>CRS</dt><dd>${a.crs}</dd>
              <dt>Unidades</dt><dd>${a.unitSystemDisplay}</dd>
            </dl>
            <button class="btn-primary" data-select="${a.id}">Presentar el activo</button>
          </li>
        `,
            )
            .join('')}
      </ul>
    `;

        section.querySelectorAll<HTMLButtonElement>('[data-select]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const assetId = btn.dataset.select!;
                const asset = assets.find((a) => a.id === assetId);
                if (!asset) return;
                setSelectedAsset(asset);
                window.location.href = `/app/scene?asset_id=${asset.id}`;
            });
        });
    } catch (err) {
        const message =
            err instanceof ApiError && err.status === 401
                ? 'Sesión expirada. Inicia sesión de nuevo.'
                : 'Error al cargar activos.';
        section.innerHTML = `<p class="error">${message}</p>`;
        if (err instanceof ApiError && err.status === 401) {
            setTimeout(() => {
                sessionStorage.clear();
                window.location.href = '/login';
            }, 1500);
        }
    }
}