/** What a framed window shows. */
export interface View {
  title: string;
  /** Where the link in the title bar goes. */
  link: string;
  /** The page to show in the window. */
  frame: string;
}

const SLOW_AFTER = 15_000;

// A scrolling window inside a scrolling page is awkward on a phone, so small screens only get the title bar.
const smallScreen = window.matchMedia('(max-width: 40rem)');
const views = new Map<string, View>();
smallScreen.addEventListener('change', () => views.forEach((view, id) => showPage(id, view)));

/** Shows a page in the FramedWindow component called `id`. */
export function showPage(id: string, view: View) {
  views.set(id, view);
  document.getElementById(`${id}-name`)!.textContent = view.title;
  (document.getElementById(`${id}-link`) as HTMLAnchorElement).href = view.link;

  const content = document.getElementById(`${id}-content`)!;
  if (smallScreen.matches) content.replaceChildren();
  else showFrame(content, view);
}

/** Empties the window, so its page stops running. */
export function clearPage(id: string) {
  views.delete(id);
  document.getElementById(`${id}-content`)!.replaceChildren();
}

function showFrame(content: HTMLElement, { title, frame: address }: View) {
  // A new frame each time, so the browser's back button still leaves the page as expected.
  const frame = document.createElement('iframe');
  frame.title = title;
  // Without allow-same-origin and allow-top-navigation, the page can't use cookies or leave its window.
  frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox');

  const loading = document.createElement('p');
  loading.className = 'loading';
  loading.textContent = 'Loading…';
  content.replaceChildren(frame, loading);

  whenNear(content, () => {
    const slow = setTimeout(() => {
      loading.textContent = 'Still loading. You can also use the link above.';
    }, SLOW_AFTER);
    frame.addEventListener('load', () => {
      clearTimeout(slow);
      loading.remove();
    });
    frame.src = address;
  });
}

/** Runs `action` once, when the visitor scrolls within 300px of `element`. */
export function whenNear(element: Element, action: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        action();
      }
    },
    { rootMargin: '300px' },
  );
  observer.observe(element);
}

/** Hands out items in random order. Nothing repeats until everything has had a turn. */
export function dealer<T>(items: T[]): () => T {
  let order: T[] = [];
  let last: T | undefined;
  return () => {
    if (order.length === 0) {
      order = shuffle(items);
      // Don't start a new shuffle with the item that ended the previous one.
      if (order.at(-1) === last) order.reverse();
    }
    return (last = order.pop()!);
  };
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
