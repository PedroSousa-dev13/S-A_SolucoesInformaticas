// Scroll reveal one-shot para seccoes publicas. Sem bibliotecas externas.
// As classes que escondem so sao adicionadas por JS; sem JS tudo fica visivel.
(() => {
    const pendingClass = "sasolucoes-reveal--pending";
    const revealedClass = "sasolucoes-reveal--revealed";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !("IntersectionObserver" in window)) {
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) {
                continue;
            }

            entry.target.classList.remove(pendingClass);
            entry.target.classList.add(revealedClass);

            // Linha do processo: desenha-se progressivamente por passo.
            if (entry.target.classList.contains("sa-process__step")) {
                const proc = entry.target.closest(".sa-process");
                if (proc) {
                    const steps = Array.from(proc.querySelectorAll(".sa-process__step"));
                    const idx = steps.indexOf(entry.target);
                    const progress = steps.length ? (idx + 1) / steps.length : 1;
                    proc.style.setProperty("--sa-process-progress", String(progress));
                }
            }

            // Linha do tempo (/historia): a espinha preenche-se à medida que
            // os marcos vão aparecendo, como no processo da página inicial.
            if (entry.target.classList.contains("sa-timeline__item")) {
                const timeline = entry.target.closest(".sa-timeline");
                if (timeline) {
                    const items = Array.from(timeline.querySelectorAll(".sa-timeline__item"));
                    const idx = items.indexOf(entry.target);
                    const progress = items.length ? (idx + 1) / items.length : 1;
                    timeline.style.setProperty("--sa-timeline-progress", String(progress));
                }
            }

            // Contagem animada para stats
            if (entry.target.classList.contains("sa-stats-bar")) {
                animateCounters(entry.target);
            }

            observer.unobserve(entry.target);
        }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });

    function animateCounters(statsBar) {
        // Suporta contadores aninhados (ex.: <span data-count="150">0</span>+
        // dentro de .sa-stat__value) sem perder sufixos como "+" ou "%".
        const counters = statsBar.querySelectorAll("[data-count]");
        const duration = 1800; // ms
        const startTime = performance.now();

        function easeOutCubic(t) {
            return 1 - Math.pow(1 - t, 3);
        }

        function updateCounters(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = easeOutCubic(progress);

            let allDone = true;
            counters.forEach(counter => {
                const target = parseInt(counter.dataset.count, 10);
                const current = Math.floor(target * eased);
                if (current < target) allDone = false;
                counter.textContent = current.toLocaleString();
            });

            if (!allDone && progress < 1) {
                requestAnimationFrame(updateCounters);
            } else {
                counters.forEach(counter => {
                    counter.textContent = parseInt(counter.dataset.count, 10).toLocaleString();
                });
            }
        }

        requestAnimationFrame(updateCounters);
    }

    function init() {
        document
            .querySelectorAll(`[data-reveal]:not(.${revealedClass}):not(.${pendingClass})`)
            .forEach((element) => {
                element.classList.add(pendingClass);
                observer.observe(element);
            });

        // Reinicia a linha do processo para que ela desenhe a acompanhar os passos.
        document.querySelectorAll(".sa-process").forEach((proc) => {
            if (proc.querySelector(`.sa-process__step.${pendingClass}`)) {
                proc.style.setProperty("--sa-process-progress", "0");
            }
        });
    }

    document.addEventListener("DOMContentLoaded", init);
    document.addEventListener("enhancedload", init);
    init();
})();