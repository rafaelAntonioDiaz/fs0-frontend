import './style.css';
import { renderLogin } from './pages/login';
import { renderApp } from './pages/app';
import { renderScene } from './pages/scene';
import { renderAbout } from './pages/about';
import { installE2EHooks } from './e2eHooks';

function route(): void {
    const path = window.location.pathname;
    const root = document.querySelector<HTMLDivElement>('#app')!;

    if (path === '/' || path === '') {
        window.location.href = '/app';
        return;
    }

    if (path === '/login') {
        renderLogin(root);
        return;
    }

    if (path === '/app' || path === '/app/') {
        renderApp(root);
        return;
    }

    if (path === '/app/scene') {
        renderScene(root);
        return;
    }

    if (path === '/about') {
        renderAbout(root);
        return;
    }

    root.innerHTML = `<main><h1>404</h1><p>Ruta no encontrada: ${path}</p></main>`;
}

route();
installE2EHooks();