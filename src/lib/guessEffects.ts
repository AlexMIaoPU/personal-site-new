const CELEBRATION = 1_300;
const COLOURS = ['#f2c14e', '#ff9f63', '#8cc4f0', '#ecdbbc'];

const prefersStillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A wrong guess: the reels shake their head, and their edges flash in `color`. */
export function shake(reels: HTMLElement, color: string) {
  for (const drum of reels.children) {
    drum.animate({ borderColor: [color, color, 'transparent'] }, { duration: 900, easing: 'ease-out' });
  }
  if (prefersStillness()) return;
  reels.animate(
    { transform: [0, -10, 10, -8, 8, -4, 4, 0].map((x) => `translateX(${x}px)`) },
    { duration: 450, easing: 'ease-in-out' },
  );
}

/** A correct guess: the reels light up one after the other and throw confetti. Resolves when it's over. */
export function celebrate(reels: HTMLElement): Promise<void> {
  const still = prefersStillness();
  [...reels.children].forEach((drum, i) => {
    const glow = { borderColor: COLOURS[0], boxShadow: `0 0 2rem ${COLOURS[0]}80` };
    drum.animate(glow, { duration: 300, delay: i * 120, fill: 'both' });
    if (still) return;
    drum.animate(
      { transform: ['scale(1)', 'scale(1.1)', 'scale(0.97)', 'scale(1)'] },
      { duration: 500, delay: i * 120, easing: 'ease-out' },
    );
  });
  if (!still) throwConfetti(reels);

  return new Promise((resolve) => {
    setTimeout(() => {
      for (const drum of reels.children) drum.getAnimations().forEach((animation) => animation.cancel());
      resolve();
    }, CELEBRATION);
  });
}

function throwConfetti(reels: HTMLElement) {
  // Not so wide that a phone's page could be scrolled sideways.
  const reach = Math.min(220, window.innerWidth * 0.42);
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position: absolute; top: 50%; left: 50%; pointer-events: none;';

  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('i');
    piece.style.cssText = `position: absolute; width: 8px; height: 8px; opacity: 0; background: ${COLOURS[i % COLOURS.length]};`;
    layer.append(piece);

    const angle = Math.random() * 2 * Math.PI;
    const distance = reach * (0.4 + Math.random() * 0.6);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance * 0.7;
    const turn = Math.random() * 720 - 360;
    piece.animate(
      [
        { transform: 'translate(0, 0)', opacity: 1, easing: 'ease-out' },
        { transform: `translate(${x}px, ${y}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.5, easing: 'ease-in' },
        { transform: `translate(${x}px, ${y + 90}px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 300, delay: 100 },
    );
  }

  reels.append(layer);
  setTimeout(() => layer.remove(), CELEBRATION);
}
