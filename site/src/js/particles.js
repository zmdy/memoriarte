/**
 * Memoriarte — Partículas da hero (particles.js, MIT)
 * Poeira dourada subindo devagar, atrás do conteúdo da hero. O contêiner é #particles-js.
 * A biblioteca vem de public/vendor/particles.js, carregada como script clássico no index.html.
 */

export function initHeroParticles() {
  const alvo = document.getElementById('particles-js');
  if (!alvo || typeof window.particlesJS !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  window.particlesJS('particles-js', {
    particles: {
      number: { value: 35, density: { enable: true, value_area: 800 } },
      color: { value: '#c97c54' },
      shape: { type: 'circle' },
      opacity: {
        value: 0.25,
        random: true,
        anim: { enable: true, speed: 0.5, opacity_min: 0.05, sync: false }
      },
      size: {
        value: 6,
        random: true,
        anim: { enable: true, speed: 2, size_min: 2, sync: false }
      },
      line_linked: { enable: false },
      move: {
        enable: true,
        speed: 1.2,
        direction: 'top',
        random: true,
        straight: false,
        out_mode: 'out',
        bounce: false,
        attract: { enable: false }
      }
    },
    interactivity: {
      detect_on: 'canvas',
      events: { onhover: { enable: false }, onclick: { enable: false }, resize: true }
    },
    retina_detect: true
  });
}
