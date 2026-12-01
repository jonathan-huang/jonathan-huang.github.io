(function () {
    'use strict';
    const profile = document.querySelector('.home-profile');
    const narrative = document.getElementById('personal-narrative');
    const header = document.getElementById('header');
    if (!profile || !narrative || !header || !window.matchMedia) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let moving = false;
    let touchStart = null;

    function eligible(event) {
        return !reducedMotion.matches && !document.body.classList.contains('pushed') &&
            !event.target.closest('#header, #sidebar, input, textarea, select, [contenteditable]') &&
            // Let an oversized profile scroll normally on short screens or at high zoom.
            profile.offsetHeight <= window.innerHeight - header.offsetHeight + 4;
    }

    function destination(direction, start) {
        const narrativeTop = Math.max(0, narrative.getBoundingClientRect().top + window.scrollY - header.offsetHeight);
        if (direction > 0 && start < narrativeTop - 4) return narrativeTop;
        if (direction < 0 && start > 4 && start <= narrativeTop + 4) return 0;
        return null; // Inside the essay: preserve ordinary scrolling.
    }

    function moveTo(top) {
        moving = true;
        window.scrollTo({ top: top, behavior: 'smooth' });
        // Absorb the rest of this wheel gesture so momentum cannot reverse the transition.
        window.setTimeout(function () { moving = false; }, 900);
    }

    window.addEventListener('wheel', function (event) {
        if (!eligible(event) || event.ctrlKey || event.metaKey ||
            Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
        if (moving) { event.preventDefault(); return; }
        const top = destination(event.deltaY, window.scrollY);
        if (top === null) return;
        event.preventDefault();
        moveTo(top);
    }, { passive: false });

    // Touch keeps native dragging; complete the transition when the swipe ends.
    window.addEventListener('touchstart', function (event) {
        touchStart = event.touches.length === 1 && eligible(event) && !moving
            ? { y: event.touches[0].clientY, scroll: window.scrollY } : null;
    }, { passive: true });
    window.addEventListener('touchend', function (event) {
        const start = touchStart;
        touchStart = null;
        if (!start || !event.changedTouches.length || !eligible(event)) return;
        const distance = start.y - event.changedTouches[0].clientY;
        if (Math.abs(distance) < 20) return;
        const top = destination(distance, start.scroll);
        if (top !== null) moveTo(top);
    }, { passive: true });
    window.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });
}());
