// ============================================================
// SASolocões — efeitos do site público (dark / wine).
// Portado do design original da landing page para o Blazor:
//  - as páginas públicas são SSR estático, logo não há circuit
//    nem JS interop: tudo corre aqui, uma vez, a partir do layout;
//  - os handlers são delegados no `document`, por isso continuam a
//    funcionar depois da navegação melhorada do Blazor;
//  - o canvas e o rótulo giratório são revalidados em cada
//    `enhancedload`, sem duplicar loops nem timers.
// ============================================================
(() => {
    'use strict';

    const reduceMotion = () =>
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Rotating label ----------
    let rotateTimer = 0;

    // ---------- Hero highlight rotation ----------
    let highlightTimer = 0;
    let highlightFadeTimer = 0;
    let highlightIndex = 0;
    let highlightItems = [];
    let highlightTitleEl = null;
    let highlightTextEl = null;
    let highlightFaceEl = null;
    let highlightDotsEl = null;
    let highlightProgressEl = null;

    function startRotatingLabel() {
        if (rotateTimer) {
            return;
        }

        rotateTimer = window.setInterval(() => {
            const labels = document.querySelectorAll('.sa-rotating-label span');
            if (!labels.length) {
                return;
            }

            let current = 0;
            for (let i = 0; i < labels.length; i += 1) {
                if (labels[i].classList.contains('is-active')) {
                    current = i;
                    break;
                }
            }

            labels[current].classList.remove('is-active');
            labels[(current + 1) % labels.length].classList.add('is-active');
        }, 2200);
    }

    // ---------- Hero highlight rotation ----------
    function stopHeroHighlights() {
        if (highlightTimer) {
            window.clearInterval(highlightTimer);
            highlightTimer = 0;
        }
        if (highlightFadeTimer) {
            window.clearTimeout(highlightFadeTimer);
            highlightFadeTimer = 0;
        }
        if (highlightProgressEl) {
            highlightProgressEl.classList.remove('is-running');
        }
    }

    function updateHighlightDots() {
        if (!highlightDotsEl) {
            return;
        }

        highlightDotsEl.querySelectorAll('button').forEach((dot, i) => {
            const active = i === highlightIndex;
            dot.classList.toggle('is-active', active);
            if (active) {
                dot.setAttribute('aria-current', 'true');
            } else {
                dot.removeAttribute('aria-current');
            }
        });
    }

    function restartHighlightProgress() {
        if (!highlightProgressEl) {
            return;
        }

        // Remove + reflow + repõe para reiniciar a animação CSS sincronizada
        // com o intervalo de rotação.
        highlightProgressEl.classList.remove('is-running');
        void highlightProgressEl.offsetWidth;
        highlightProgressEl.classList.add('is-running');
    }

    function showHighlight(index) {
        highlightIndex = index;
        const next = highlightItems[highlightIndex] || {};

        // Rotação 3D tipo cubo: gira a face para a direita, troca o
        // conteúdo quando está de lado e gira de volta para a frente.
        if (highlightFaceEl) {
            highlightFaceEl.classList.add('is-flipping');
        }
        if (highlightFadeTimer) {
            window.clearTimeout(highlightFadeTimer);
        }
        highlightFadeTimer = window.setTimeout(() => {
            if (highlightTitleEl) {
                highlightTitleEl.textContent = next.title ?? '';
            }
            if (highlightTextEl) {
                highlightTextEl.textContent = next.text ?? '';
            }
            if (highlightFaceEl) {
                highlightFaceEl.classList.remove('is-flipping');
            }
        }, 300);

        updateHighlightDots();
        restartHighlightProgress();
    }

    function highlightTick() {
        showHighlight((highlightIndex + 1) % highlightItems.length);
    }

    function startHeroHighlights() {
        stopHeroHighlights();

        if (reduceMotion()) {
            return;
        }

        // O [StreamRendering] pode duplicar elementos com o mesmo ID no DOM
        // (HTML inicial vazio + streaming com dados). Usar querySelectorAll e
        // escolher o primeiro que tenha dados válidos evita ler o vazio.
        const dataEls = document.querySelectorAll('#sa-hero-highlights');
        if (!dataEls.length) {
            return;
        }

        let dataEl = null;
        for (const el of dataEls) {
            const text = (el.textContent || '').trim();
            if (text && text !== '[]') {
                dataEl = el;
                break;
            }
        }
        if (!dataEl) {
            dataEl = dataEls[dataEls.length - 1];
        }

        let items;
        try {
            items = JSON.parse(dataEl.textContent || '[]');
        } catch {
            return;
        }

        if (!Array.isArray(items) || items.length < 2) {
            return;
        }

        highlightItems = items;
        highlightTitleEl = document.getElementById('sa-hero-highlight-title');
        highlightTextEl = document.getElementById('sa-hero-highlight-text');
        if (!highlightTitleEl || !highlightTextEl) {
            return;
        }

        highlightFaceEl = document.querySelector('.sa-hero__highlight-face');
        highlightDotsEl = document.querySelector('.sa-hero__card-dots');
        highlightProgressEl = document.querySelector('.sa-hero__card-progress');

        highlightTitleEl.style.transition = highlightTitleEl.style.transition || 'opacity .2s ease';
        highlightTextEl.style.transition = highlightTextEl.style.transition || 'opacity .2s ease';

        highlightIndex = 0;
        updateHighlightDots();
        restartHighlightProgress();
        highlightTimer = window.setInterval(highlightTick, 15000);
    }

    // ---------- Reactive particle background ----------
    const particles = { canvas: null, ctx: null, items: [], mouse: { x: -9999, y: -9999 }, frame: 0 };

    function resizeCanvas() {
        const canvas = particles.canvas;
        if (!canvas) {
            return;
        }

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const count = Math.min(90, Math.floor((canvas.width * canvas.height) / 16000));
        particles.items = Array.from({ length: count }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            r: Math.random() * 2.6 + 1.0,
            phase: Math.random() * Math.PI * 2
        }));
    }

    function drawParticles() {
        const { canvas, ctx } = particles;
        if (!canvas || !ctx) {
            return;
        }

        // O layout pode ser substituído pela navegação melhorada.
        if (!canvas.isConnected) {
            particles.frame = 0;
            particles.canvas = null;
            particles.ctx = null;
            return;
        }

        const w = canvas.width;
        const h = canvas.height;
        const items = particles.items;

        ctx.clearRect(0, 0, w, h);

        // Tempo para a oscilação autónoma (independente do rato).
        const t = performance.now() * 0.001;

        for (const p of items) {
            // Oscilação própria: cada partícula deriva com um ritmo sinusoidal
            // único, para o fundo "respirar" mesmo sem interação.
            p.vx += Math.sin(t * 0.9 + p.phase + p.y * 0.002) * 0.004;
            p.vy += Math.cos(t * 0.7 + p.phase * 1.3 + p.x * 0.002) * 0.004;

            const dx = particles.mouse.x - p.x;
            const dy = particles.mouse.y - p.y;
            const dist = Math.hypot(dx, dy);

            if (dist < 180 && dist > 0) {
                const force = ((180 - dist) / 180) * 0.025;
                p.vx += (dx / dist) * force;
                p.vy += (dy / dist) * force;
            }

            p.vx *= 0.985;
            p.vy *= 0.985;
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > w) p.vx *= -1;
            if (p.y < 0 || p.y > h) p.vy *= -1;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,120,150,0.7)';
            ctx.fill();
        }

        for (let i = 0; i < items.length; i += 1) {
            for (let j = i + 1; j < items.length; j += 1) {
                const a = items[i];
                const b = items[j];
                const d = Math.hypot(a.x - b.x, a.y - b.y);

                if (d < 140) {
                    ctx.strokeStyle = `rgba(255,80,120,${((1 - d / 140) * 0.4).toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        particles.frame = window.requestAnimationFrame(drawParticles);
    }

    function startCanvas() {
        // A navegação melhorada pode deixar o canvas anterior destacado:
        // descartá-lo para que o novo seja inicializado.
        if (particles.canvas && !particles.canvas.isConnected) {
            if (particles.frame) {
                window.cancelAnimationFrame(particles.frame);
                particles.frame = 0;
            }
            particles.canvas = null;
            particles.ctx = null;
        }

        const canvas = document.getElementById('sa-bg-canvas');
        if (!canvas || !canvas.isConnected) {
            return;
        }

        if (particles.canvas === canvas) {
            // Se a navegacao melhorada resetou as dimensoes (ex.: width=300
            // por defeito), reajustar; caso contrario, nao fazer nada.
            if (canvas.width === window.innerWidth && canvas.height === window.innerHeight) {
                return;
            }
        }

        if (particles.frame) {
            window.cancelAnimationFrame(particles.frame);
            particles.frame = 0;
        }

        particles.canvas = canvas;
        particles.ctx = canvas.getContext('2d');
        resizeCanvas();

        if (!reduceMotion()) {
            particles.frame = window.requestAnimationFrame(drawParticles);
        }
    }

    // ---------- Delegated pointer effects ----------
    function onPointerMove(event) {
        if (reduceMotion()) {
            return;
        }

        const glowTarget = event.target instanceof Element
            ? event.target.closest('.sa-bento__item, .sa-process__step, .sa-card, .sa-dossier-card, .sa-timeline__card, .sa-value-card, .sa-hero__card, .sa-cta, .sa-about__panel')
            : null;

        if (!glowTarget) {
            return;
        }

        const rect = glowTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return;
        }

        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        glowTarget.style.setProperty('--mx', `${x.toFixed(2)}%`);
        glowTarget.style.setProperty('--my', `${y.toFixed(2)}%`);

        // 3D tilt nos cartões do bento, passos do processo e cartões da linha do tempo.
        const isTimelineCard = glowTarget.classList.contains('sa-timeline__card');
        const isHeroCard = glowTarget.classList.contains('sa-hero__card');
        if (glowTarget.classList.contains('sa-bento__item') || glowTarget.classList.contains('sa-process__step') || glowTarget.classList.contains('sa-dossier-card') || isTimelineCard || isHeroCard) {
            const tx = ((event.clientX - rect.left) / rect.width) - 0.5;
            const ty = ((event.clientY - rect.top) / rect.height) - 0.5;
            const tilt = isHeroCard ? 5 : (glowTarget.classList.contains('sa-bento__item') || glowTarget.classList.contains('sa-dossier-card')) ? 14 : (isTimelineCard ? 6 : 8);
            // Na linha do tempo e no cartão do herói, sem deslocamento lateral:
            // o desvio ficaria assimétrico face ao layout centrado.
            const shift = (isTimelineCard || isHeroCard) ? '' : ' translateX(6px)';
            glowTarget.style.transform =
                `perspective(900px) rotateY(${(tx * tilt).toFixed(2)}deg) ` +
                `rotateX(${(-ty * tilt).toFixed(2)}deg)${shift} scale(1.015)`;
        }
    }

    function onPointerOut(event) {
        const card = event.target instanceof Element
            ? event.target.closest('.sa-bento__item, .sa-process__step, .sa-dossier-card, .sa-timeline__card, .sa-hero__card')
            : null;

        if (card && !card.contains(event.relatedTarget)) {
            card.style.transform = '';
        }
    }

    function onPointerGlobal(event) {
        particles.mouse.x = event.clientX;
        particles.mouse.y = event.clientY;
    }

    function onPointerLeave() {
        particles.mouse.x = -9999;
        particles.mouse.y = -9999;
    }

    // ---------- Mobile navigation ----------
    function onClick(event) {
        if (!(event.target instanceof Element)) {
            return;
        }

        // Pontos do cartão do herói: saltar para um destaque específico.
        const dot = event.target.closest('.sa-hero__card-dots button');
        if (dot && highlightItems.length > 1) {
            const index = Number(dot.getAttribute('data-index'));
            if (Number.isInteger(index) && index >= 0 && index < highlightItems.length && index !== highlightIndex) {
                showHighlight(index);
                // Recomeça o intervalo para dar os 15s completos de leitura.
                if (highlightTimer) {
                    window.clearInterval(highlightTimer);
                    highlightTimer = window.setInterval(highlightTick, 15000);
                }
            }
            return;
        }

        const toggle = event.target.closest('.sa-nav__toggle');
        if (toggle) {
            const nav = toggle.closest('.sa-nav');
            if (!nav) {
                return;
            }

            const open = nav.classList.toggle('sa-nav--open');
            toggle.setAttribute('aria-expanded', String(open));
            return;
        }

        // Fechar o menu ao escolher um destino.
        const link = event.target.closest('.sa-nav__links a');
        if (link) {
            const nav = link.closest('.sa-nav');
            if (nav) {
                nav.classList.remove('sa-nav--open');
                nav.querySelector('.sa-nav__toggle')?.setAttribute('aria-expanded', 'false');
            }
        }
    }

    function onKeyDown(event) {
        if (event.key !== 'Escape') {
            return;
        }

        const nav = document.querySelector('.sa-nav--open');
        if (nav) {
            nav.classList.remove('sa-nav--open');
            nav.querySelector('.sa-nav__toggle')?.setAttribute('aria-expanded', 'false');
        }
    }

    // ---------- Init ----------
    function init() {
        startRotatingLabel();
        startCanvas();
        startHeroHighlights();
        startStatCounters();
    }

    // ---------- Contador animado das estatísticas ----------
    function startStatCounters() {
        const counters = document.querySelectorAll(
            '.sa-stat__value[data-count], .sa-stat__value [data-count], .sa-hero__card-stats [data-count]');
        if (!counters.length) {
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) {
                    return;
                }
                const el = entry.target;
                if (el.dataset.counted === '1') {
                    return;
                }
                observer.unobserve(el);

                // data-decimals permite valores como 9,2 (NPS); o sufixo
                // (+, %, /10) vive fora do span e não é tocado.
                const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10) || 0;
                const format = (value) => decimals > 0
                    ? value.toFixed(decimals).replace('.', ',')
                    : Math.floor(value).toString();

                const target = parseFloat(el.getAttribute('data-count') || '0');
                if (!Number.isFinite(target) || target <= 0) {
                    el.textContent = format(target);
                    el.dataset.counted = '1';
                    return;
                }

                const start = performance.now();
                const duration = 900;
                const tick = (now) => {
                    const elapsed = now - start;
                    const progress = Math.min(elapsed / duration, 1);
                    const ease = 1 - Math.pow(1 - progress, 3);
                    el.textContent = format(target * ease);
                    if (progress < 1) {
                        requestAnimationFrame(tick);
                    } else {
                        el.textContent = format(target);
                        el.dataset.counted = '1';
                    }
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.5 });

        counters.forEach((el) => observer.observe(el));
    }

    function initOnce() {
        document.addEventListener('mousemove', onPointerGlobal, { passive: true });
        document.addEventListener('mouseleave', onPointerLeave, { passive: true });
        document.addEventListener('mousemove', onPointerMove, { passive: true });
        document.addEventListener('mouseout', onPointerOut, { passive: true });
        document.addEventListener('click', onClick);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('resize', resizeCanvas, { passive: true });

        // A navegação melhorada do Blazor troca o layout: revalidar.
        document.addEventListener('enhancedload', stopHeroHighlights);
        document.addEventListener('enhancedload', init);
        // Fallback robusto: a navegacao melhorada nem sempre dispara
        // 'enhancedload' de forma fiavel, por isso observamos o DOM e
        // reinicializamos o canvas quando um novo #sa-bg-canvas aparece.
        const canvasObserver = new MutationObserver(() => {
            startCanvas();
        });
        canvasObserver.observe(document.documentElement, { childList: true, subtree: true });

        window.addEventListener('beforeunload', () => {
            if (particles.frame) {
                window.cancelAnimationFrame(particles.frame);
            }
            if (rotateTimer) {
                window.clearInterval(rotateTimer);
            }
            stopHeroHighlights();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initOnce();
            init();
        });
    } else {
        initOnce();
        init();
    }
})();
