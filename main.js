(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll progress bar under the sticky header
  const progress = document.querySelector('.progress-bar');
  if (progress) {
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      progress.style.transform = 'scaleX(' + (max > 0 ? doc.scrollTop / max : 0) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Reveal-on-scroll (replaces the design's animation-timeline: view())
  const revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  // Mouse-follow background glow
  if (!reduceMotion) {
    window.addEventListener('pointermove', e => {
      const r = document.documentElement.style;
      r.setProperty('--mx', (e.clientX / window.innerWidth * 100).toFixed(2) + '%');
      r.setProperty('--my', (e.clientY / window.innerHeight * 100).toFixed(2) + '%');
    }, { passive: true });
  }

  // Portrait: show the "SR" fallback until assets/portrait.jpg exists
  const img = document.getElementById('portrait-img');
  if (img) {
    const showFallback = () => img.closest('.portrait').classList.add('no-photo');
    if (img.complete && img.naturalWidth === 0) showFallback();
    img.addEventListener('error', showFallback);
  }
})();
