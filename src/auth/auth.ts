const TOKEN_KEY = 'fs0.jwt';
const TENANT_KEY = 'fs0.tenantId';
const EMAIL_KEY = 'fs0.email';

export interface AuthState {
    token: string;
    tenantId: string;
    email: string;
}

export function saveAuth(state: AuthState): void {
    sessionStorage.setItem(TOKEN_KEY, state.token);
    sessionStorage.setItem(TENANT_KEY, state.tenantId);
    sessionStorage.setItem(EMAIL_KEY, state.email);
}

export function loadAuth(): AuthState | null {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const tenantId = sessionStorage.getItem(TENANT_KEY);
    const email = sessionStorage.getItem(EMAIL_KEY);
    if (!token || !tenantId || !email) return null;
    return { token, tenantId, email };
}

export function clearAuth(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TENANT_KEY);
    sessionStorage.removeItem(EMAIL_KEY);
}

export function requireAuth(): AuthState {
    const state = loadAuth();
    if (!state) {
        window.location.href = '/login';
        throw new Error('Not authenticated');
    }
    return state;
}