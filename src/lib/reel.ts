export interface Reel {
  readonly value: number;
  /** Jumps straight to a value. The reel has to be visible. */
  set(value: number): void;
  /** Rolls on by a number of steps, or back if it's negative. */
  step(steps: number): void;
}

const SETTLE_AFTER = 150;
const WHEEL_STEP = 40;
const TYPING_GAP = 1_000;

const twoDigits = (value: number) => String(value).padStart(2, '0');

/**
 * Turns an element into a reel of two-digit numbers, from 00 to `count - 1`, that rolls round and round.
 * It can be swiped, dragged, scrolled, clicked, stepped with the arrow keys or typed into.
 * Each time it's rolled past its last number `onLap` gets 1, and past 00 it gets -1. Typing a number doesn't count.
 */
export function createReel(reel: HTMLElement, count: number, onLap?: (laps: number) => void): Reel {
  // The numbers are repeated many times over. Whenever the reel stops, it moves to the same number in the
  // middle copy, so it never reaches an end.
  const copies = 2 * Math.ceil(150 / count) + 1;
  const middleLap = Math.floor(copies / 2);
  const middle = middleLap * count;
  const rows = Array.from({ length: count * copies }, (_, i) => {
    const row = document.createElement('span');
    row.textContent = twoDigits(i % count);
    return row;
  });
  reel.replaceChildren(...rows);
  reel.setAttribute('aria-valuemin', '0');
  reel.setAttribute('aria-valuemax', String(count - 1));

  const rowHeight = () => rows[0].offsetHeight;
  // Three rows show at once, and the middle one is selected.
  const selectedRow = () => Math.round(reel.scrollTop / rowHeight()) + 1;

  /** The row being rolled to, or undefined when the visitor's finger is in charge. */
  let target: number | undefined;
  /** The copy of the numbers the reel was last seen in. */
  let lap = middleLap;
  let settling: ReturnType<typeof setTimeout>;
  let drag: { startY: number; startTop: number; lastY: number; lastTime: number; speed: number } | undefined;

  const currentRow = () => target ?? selectedRow();
  const value = () => currentRow() % count;

  const lapOf = (row: number) => Math.floor(row / count);

  function report() {
    const laps = lapOf(currentRow()) - lap;
    lap += laps;
    if (laps) onLap?.(laps);
    reel.setAttribute('aria-valuenow', String(value()));
    reel.setAttribute('aria-valuetext', twoDigits(value()));
  }

  function jumpTo(row: number) {
    reel.scrollTo({ top: (row - 1) * rowHeight(), behavior: 'instant' });
  }

  function rollTo(row: number) {
    // Holding a key down can outrun the move back to the middle, so do it here too when an end gets near.
    const laps = Math.abs(row - middle) > 110 ? Math.round((row - middle) / count) * count : 0;
    if (laps) {
      reel.scrollTo({ top: reel.scrollTop - laps * rowHeight(), behavior: 'instant' });
      row -= laps;
      lap -= laps / count;
    }
    target = row;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reel.scrollTo({ top: (row - 1) * rowHeight(), behavior: still ? 'instant' : 'smooth' });
    settleSoon();
    report();
  }

  function settleSoon() {
    clearTimeout(settling);
    settling = setTimeout(() => {
      if (drag) return;
      report();
      moveTo(value());
    }, SETTLE_AFTER);
  }

  /** Jumps to a number in the middle copy, which isn't a lap. */
  function moveTo(next: number) {
    target = undefined;
    jumpTo(middle + next);
    lap = middleLap;
    report();
  }

  /** Rolls to a number in the middle copy, which isn't a lap either. */
  function rollToNumber(next: number) {
    lap = middleLap;
    rollTo(middle + next);
  }

  reel.addEventListener('scroll', () => {
    settleSoon();
    report();
  });
  reel.addEventListener('touchstart', () => (target = undefined), { passive: true });

  let wheelTotal = 0;
  reel.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return; // Zooming the page.
      event.preventDefault();
      if (Math.sign(event.deltaY) !== Math.sign(wheelTotal)) wheelTotal = 0;
      wheelTotal += event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * WHEEL_STEP;
      if (Math.abs(wheelTotal) < WHEEL_STEP) return;
      rollTo(currentRow() + Math.sign(wheelTotal));
      wheelTotal = 0;
    },
    { passive: false },
  );

  // Touch screens scroll the reel by themselves. A mouse needs help to drag it.
  reel.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    target = undefined;
    reel.setPointerCapture(event.pointerId);
    reel.style.scrollSnapType = 'none';
    drag = { startY: event.clientY, startTop: reel.scrollTop, lastY: event.clientY, lastTime: event.timeStamp, speed: 0 };
  });
  reel.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const elapsed = event.timeStamp - drag.lastTime;
    if (elapsed > 0) drag.speed = (drag.lastY - event.clientY) / elapsed;
    drag.lastY = event.clientY;
    drag.lastTime = event.timeStamp;
    reel.scrollTop = drag.startTop + drag.startY - event.clientY;
  });
  const release = (event: PointerEvent) => {
    if (!drag) return;
    const { startY, lastTime, speed } = drag;
    drag = undefined;
    const row = selectedRow();
    reel.style.scrollSnapType = '';

    if (Math.abs(event.clientY - startY) < 4) {
      // A click: roll to the number under the pointer.
      const { top, height } = reel.getBoundingClientRect();
      rollTo(row + Math.round((event.clientY - top - height / 2) / rowHeight()));
    } else {
      // A flick keeps rolling for a while, unless the mouse stopped before letting go.
      const flick = event.timeStamp - lastTime < 60 ? Math.round((speed * 250) / rowHeight()) : 0;
      rollTo(row + Math.max(-30, Math.min(30, flick)));
    }
  };
  reel.addEventListener('pointerup', release);
  reel.addEventListener('pointercancel', release);

  let typed = '';
  let lastTyped = 0;
  reel.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };

    if (event.key in steps) {
      rollTo(currentRow() + steps[event.key]);
    } else if (event.key === 'Home') {
      rollToNumber(0);
    } else if (event.key === 'End') {
      rollToNumber(count - 1);
    } else if (/^\d$/.test(event.key)) {
      const continuing = typed.length === 1 && event.timeStamp - lastTyped < TYPING_GAP;
      typed = continuing && Number(typed + event.key) < count ? typed + event.key : event.key;
      lastTyped = event.timeStamp;
      rollToNumber(Number(typed));
    } else {
      return;
    }
    event.preventDefault();
  });

  return {
    get value() {
      return value();
    },
    set: moveTo,
    step(steps) {
      rollTo(currentRow() + steps);
    },
  };
}
