(function () {
    'use strict';
    const profile = document.querySelector('.home-profile');
    const research = document.getElementById('selected-research');
    const header = document.getElementById('header');
    if (!profile || !research || !header || !window.matchMedia) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const duration = 650;
    let moving = false, touchStart = null, settling = false;
    let lastWheel = -Infinity, previousY = window.scrollY;

    function boundary() {
        return Math.max(0, research.getBoundingClientRect().top + window.scrollY - header.offsetHeight);
    }
    function enabled() {
        return !reducedMotion.matches && !document.body.classList.contains('pushed');
    }
    function eligible(event) {
        return enabled() && !event.target.closest('#header, #sidebar, a, button, input, textarea, select, [contenteditable]');
    }
    function fade() {
        const end = boundary();
        profile.style.opacity = reducedMotion.matches || !end
            ? '' : String(1 - Math.min(1, Math.max(0, window.scrollY / end)));
    }
    function destination(direction, start, projected) {
        const end = boundary();
        // On short screens, let the visitor read all opening content first.
        const overflow = Math.max(0, profile.offsetHeight - (window.innerHeight - header.offsetHeight));
        if (direction > 0 && start < end - 4 && projected >= overflow - 4) return end;
        if (direction < 0 && start > 4 && projected <= end + 4) return 0;
        return null;
    }
    function moveTo(top) {
        if (moving) return;
        moving = true;
        settling = false;
        const from = window.scrollY, started = performance.now();
        function frame(now) {
            if (!enabled()) { moving = false; fade(); return; }
            const progress = Math.min(1, (now - started) / duration);
            const eased = progress < .5 ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;
            // Keep the destination aligned after viewport or language changes.
            const target = top === 0 ? 0 : boundary();
            window.scrollTo({ top: from + (target - from) * eased, behavior: 'instant' });
            previousY = window.scrollY;
            fade();
            if (progress < 1) window.requestAnimationFrame(frame);
            else { moving = false; settling = true; }
        }
        window.requestAnimationFrame(frame);
    }
    window.addEventListener('wheel', function (event) {
        if (!eligible(event) || event.ctrlKey || event.metaKey ||
            Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
        const now = performance.now();
        const momentum = settling && now - lastWheel < 160;
        lastWheel = now;
        if (moving || momentum) { event.preventDefault(); return; }
        settling = false;
        const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
        const top = destination(delta, window.scrollY, window.scrollY + delta);
        if (top === null) return;
        event.preventDefault();
        moveTo(top);
    }, { passive: false });
    window.addEventListener('touchstart', function (event) {
        touchStart = event.touches.length === 1 && eligible(event) && !moving
            ? { y: event.touches[0].clientY, scroll: window.scrollY } : null;
    }, { passive: true });
    window.addEventListener('touchmove', function (event) {
        if (moving && eligible(event)) event.preventDefault();
    }, { passive: false });
    window.addEventListener('touchend', function (event) {
        const start = touchStart;
        touchStart = null;
        if (!start || !event.changedTouches.length || !eligible(event)) return;
        const distance = start.y - event.changedTouches[0].clientY;
        if (Math.abs(distance) < 20) return;
        const top = destination(distance, start.scroll, start.scroll + distance);
        if (top !== null) moveTo(top);
    }, { passive: true });
    window.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });
    // Catch native scrolling across the boundary, including keyboard and touch momentum.
    window.addEventListener('scroll', function () {
        const current = window.scrollY, before = previousY;
        previousY = current;
        fade();
        if (moving || touchStart || !enabled()) return;
        const end = boundary();
        if (current < before && before >= end - 4 && current < end - 4 && current > 0) moveTo(0);
        else if (current > before && before < end - 4 && current < end) {
            const target = destination(1, before, current);
            if (target !== null) moveTo(target);
        }
    }, { passive: true });
    window.addEventListener('resize', fade);
    reducedMotion.addEventListener('change', fade);
    fade();
}());
