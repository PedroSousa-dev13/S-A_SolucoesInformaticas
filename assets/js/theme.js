// ============================================================
// SASolucoes — tema global (claro/escuro), único para todo o site
// (público, portal e administração).
//  - sem escolha explícita, segue a preferência do sistema;
//  - o botão [data-theme-toggle] alterna e guarda a escolha
//    (localStorage + cookie, para o SSR aplicar antes do paint);
//  - iniciar/terminar sessão nunca altera o tema.
// Handlers delegados no `document` e sync no `enhancedload` do Blazor:
// funcionam em SSR estático, Interactive Server e após a navegação
// melhorada (que repõe os atributos do <html> a partir do servidor).
// ============================================================
(() => {
    'use strict';

    const KEY = 'sa-theme';
    const root = document.documentElement;

    const current = () => (root.getAttribute('data-bs-theme') === 'light' ? 'light' : 'dark');

    const hasExplicitChoice = () => {
        try {
            const stored = localStorage.getItem(KEY);
            if (stored === 'light' || stored === 'dark') {
                return true;
            }
        } catch { /* armazenamento indisponível */ }
        return /(?:^|;\s*)sa-theme=(light|dark)/.test(document.cookie);
    };

    // Resolver a preferência a partir da fonte persistida (a mesma ordem do
    // script de arranque em App.razor). Não se pode ler do DOM aqui: a
    // navegação melhorada do Blazor copia os atributos do <html> a partir do
    // HTML do servidor e apaga o `data-bs-theme` antes do enhancedload.
    const resolve = () => {
        const cookie = /(?:^|;\s*)sa-theme=(light|dark)/.exec(document.cookie);
        if (cookie) {
            return cookie[1];
        }
        try {
            const stored = localStorage.getItem(KEY);
            if (stored === 'light' || stored === 'dark') {
                return stored;
            }
        } catch { /* armazenamento indisponível */ }
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
            ? 'light'
            : 'dark';
    };

    function apply(theme, persist) {
        root.setAttribute('data-bs-theme', theme);
        root.style.colorScheme = theme;

        if (persist) {
            try { localStorage.setItem(KEY, theme); } catch { /* modo privado */ }
            document.cookie = `${KEY}=${theme};path=/;max-age=31536000;SameSite=Lax`;
        }

        document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
            btn.setAttribute('aria-pressed', String(theme === 'dark'));
            btn.setAttribute('title', theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro');
        });

        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
            meta.setAttribute('content', theme === 'dark' ? '#0a0a0c' : '#f7f7f8');
        }

        document.dispatchEvent(new CustomEvent('sa-theme-change', { detail: { theme } }));
    }

    document.addEventListener('click', (event) => {
        const btn = event.target instanceof Element
            ? event.target.closest('[data-theme-toggle]')
            : null;
        if (!btn) {
            return;
        }
        apply(current() === 'dark' ? 'light' : 'dark', true);
    });

    // Sem escolha explícita, acompanha o sistema mesmo que mude a meio da sessão.
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = (event) => {
        if (!hasExplicitChoice()) {
            apply(event.matches ? 'dark' : 'light', false);
        }
    };
    if (media.addEventListener) {
        media.addEventListener('change', onSystemChange);
    }

    function sync() {
        // Sempre a partir da preferência guardada: depois de uma navegação
        // melhorada o atributo do <html> foi reposto pelo HTML do servidor.
        apply(resolve(), false);
    }

    document.addEventListener('DOMContentLoaded', sync);

    // O Blazor dispara `enhancedload` no objeto global `Blazor`, não no
    // `document` (ver blazor.web.js: Hi.create(window.Blazor)). Sem este
    // listener o tema era perdido ao entrar na área de cliente por um link.
    if (window.Blazor && typeof window.Blazor.addEventListener === 'function') {
        window.Blazor.addEventListener('enhancedload', sync);
    }
    // Compatibilidade com versões do Blazor que disparem no document.
    document.addEventListener('enhancedload', sync);

    sync();
})();