(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const canvas = document.querySelector('.ink-canvas');
  const fallback = document.querySelector('.ink-fallback');
  const trigger = document.querySelector('.ink-trigger');
  const width = 840;
  const height = 440;
  const inks = ['#493225', '#684837', '#a17150', '#a64a25', '#bb6031', '#d48355'];
  let artwork;
  let frame = 0;
  let pulseStart = null;
  let scrollAmount = 0;
  let currentScroll = 0;

  function makeArtwork() {
    if (!canvas) return null;
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const stencil = mask.getContext('2d', { willReadFrequently: true });
    if (!stencil) return null;

    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.scale(ratio, ratio);

    stencil.font = '900 245px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif';
    stencil.textAlign = 'center';
    stencil.textBaseline = 'middle';
    ['凡', '人', 'ズ'].forEach((character, index) => {
      stencil.fillText(character, 170 + index * 250, 217 + index * 7);
    });

    const pixels = stencil.getImageData(0, 0, width, height).data;
    const groups = inks.map(() => []);
    for (let y = 48; y < height - 40; y += 3) {
      for (let x = 35; x < width - 34; x += 3) {
        const alpha = pixels[(y * width + x) * 4 + 3];
        if (alpha < 45) continue;
        const shade = Math.min(2, Math.floor(Math.random() ** 2 * 3));
        const middle = x >= 295 && x < 545;
        const angle = Math.random() * Math.PI * 2;
        const reach = 14 + Math.random() ** 2 * 108;
        groups[shade + (middle ? 3 : 0)].push({
          x: x + (Math.random() - .5) * 5,
          y: y + (Math.random() - .5) * 5,
          dx: (x - width / 2) * .19 + Math.cos(angle) * reach,
          dy: (y - height / 2) * .28 + Math.sin(angle) * reach,
          radius: .55 + Math.random() * 2.05
        });
      }
    }
    return groups.some(group => group.length) ? { context, groups } : null;
  }

  function draw(time) {
    frame = 0;
    currentScroll += (scrollAmount - currentScroll) * .16;
    if (Math.abs(scrollAmount - currentScroll) < .004) currentScroll = scrollAmount;

    const progress = pulseStart === null ? 1 : Math.min(1, (time - pulseStart) / 1250);
    const burst = Math.sin(progress * Math.PI) ** 2;
    if (progress === 1) pulseStart = null;
    const spread = currentScroll * .8 + burst * 1.23;
    const { context, groups } = artwork;

    context.clearRect(0, 0, width, height);
    context.globalAlpha = 1 - currentScroll * .22 - burst * .24;
    groups.forEach((particles, index) => {
      context.fillStyle = inks[index];
      context.beginPath();
      particles.forEach(particle => {
        const x = particle.x + particle.dx * spread;
        const y = particle.y + particle.dy * spread - currentScroll * 24;
        context.moveTo(x + particle.radius, y);
        context.arc(x, y, particle.radius, 0, Math.PI * 2);
      });
      context.fill();
    });
    if (pulseStart !== null || currentScroll !== scrollAmount) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function followScroll() {
    if (!artwork || preference.matches) return;
    const previous = scrollAmount;
    scrollAmount = Math.max(0, Math.min(1, scrollY / Math.max(1, hero.offsetHeight)));
    if (previous !== scrollAmount) requestDraw();
  }

  function setMotion() {
    if (canvas) {
      if (!preference.matches && !artwork) artwork = makeArtwork();
      const enabled = Boolean(artwork) && !preference.matches;
      canvas.hidden = !enabled;
      trigger.hidden = !enabled;
      fallback.hidden = enabled;
      if (enabled) {
        followScroll();
        requestDraw();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        pulseStart = null;
      }
    }
  }

  if (trigger) {
    trigger.addEventListener('click', () => {
      pulseStart = performance.now();
      requestDraw();
    });
    addEventListener('scroll', followScroll, { passive: true });
    addEventListener('resize', followScroll);
    preference.addEventListener('change', setMotion);
    setMotion();
  }

  if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (preference.matches || target.contains(document.activeElement)) return;
        target.animate(
          [{ opacity: .48, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 420, easing: 'ease-out' }
        );
      });
    }, { threshold: .12 });
    document.querySelectorAll('[data-reveal]').forEach(section => observer.observe(section));
  }
})();
