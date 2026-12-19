import { api, ApiError } from '../api/client';
import { saveAuth, loadAuth } from '../auth/auth';

export function renderLogin(root: HTMLElement): void {
    // Si ya hay sesión, redirigir
    if (loadAuth()) {
        window.location.href = '/app';
        return;
    }

    root.innerHTML = `
    <main class="login-page">
      <form class="login-form" id="login-form" novalidate>
        <div class="login-brand">
          <img src="/logo-gpl.png" alt="Geo Petro Litix" class="brand-logo brand-logo-lg" />
          <div class="login-brand-text">
            <div class="login-brand-name">GEO PETRO LITIX AI</div>
            <div class="login-brand-sub">DOF VII · Digital Oil Field</div>
          </div>
        </div>
        <h1>Acceso</h1>
        <label>
          Email
          <input type="email" name="email" value="admin@fs0.local" required autocomplete="username" />
        </label>
        <label>
          Contraseña
          <input type="password" name="password" value="admin123" required autocomplete="current-password" />
        </label>
        <label>
          Tenant ID
          <input type="text" name="tenantId" value="00000000-0000-0000-0000-000000000001" required />
        </label>
        <button type="submit" id="login-submit">Entrar</button>
        <p class="error" id="login-error" hidden></p>
      </form>
    </main>
  `;

    const form = root.querySelector<HTMLFormElement>('#login-form')!;
    const errorEl = root.querySelector<HTMLParagraphElement>('#login-error')!;
    const submit = root.querySelector<HTMLButtonElement>('#login-submit')!;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorEl.hidden = true;
        submit.disabled = true;
        submit.textContent = 'Entrando…';

        const data = new FormData(form);
        const email = String(data.get('email') ?? '');
        const password = String(data.get('password') ?? '');
        const tenantId = String(data.get('tenantId') ?? '');

        try {
            const res = await api.login({ email, password, tenantId });
            saveAuth({ token: res.accessToken, tenantId, email });
            window.location.href = '/app';
        } catch (err) {
            const message =
                err instanceof ApiError
                    ? err.status === 401
                        ? 'Credenciales inválidas'
                        : `Error ${err.status}`
                    : 'Error de red';
            errorEl.textContent = message;
            errorEl.hidden = false;
            submit.disabled = false;
            submit.textContent = 'Entrar';
        }
    });
}