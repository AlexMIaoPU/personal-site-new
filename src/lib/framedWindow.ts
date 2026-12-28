/** What a framed window shows for one item. */
export interface View {
  year: string;
  text: string;
  title: string;
  /** Where the link in the title bar goes. */
  link: string;
  /** The page to show in the window. */
  frame: string;
  /** What small screens get instead of the page. Without it they only get the title bar. */
  preview?: () => HTMLElement;
}

const SLOW_AFTER = 15_000;

// A scrolling window inside a scrolling page is awkward on a phone, so small screens don't get the page.
const smallScreen = window.matchMedia('(max-width: 40rem)');

/** Fills the FramedWindow component called `id` with a random item, and sets up its button. */
export function showRandom<T>(id: string, items: T[], toView: (item: T) => View) {
  const find = <E extends HTMLElement = HTMLElement>(part: string) => document.getElementById(`${id}-${part}`) as E;
  const content = find('content');
  const another = find<HTMLButtonElement>('another');

  // Going through a shuffled list means nothing repeats until everything has been shown.
  const order = shuffle(items);
  let current = 0;

  function show() {
    const view = toView(order[current]);
    find('year').textContent = view.year;
    find('text').textContent = view.text;
    find('name').textContent = view.title;
    find<HTMLAnchorElement>('link').href = view.link;

    if (smallScreen.matches) content.replaceChildren(...(view.preview ? [view.preview()] : []));
    else showFrame(content, view);
  }

  another.hidden = order.length === 1;
  another.addEventListener('click', () => {
    current = (current + 1) % order.length;
    show();
  });
  smallScreen.addEventListener('change', show);

  find('window').hidden = false;
  show();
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

/** A copy of `items` in random order. */
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
