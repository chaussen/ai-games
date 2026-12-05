// The host's own page shows where others join: the address in large text and a QR code.
// Only on the computer running the host (the page opened as localhost). "Hide" removes it.

const HOST_NAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

function element(document, tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Resolves true when the panel is shown. `fetchImpl` is window.fetch. */
export async function showJoinPanel({ document, location, fetchImpl, panel }) {
  if (!HOST_NAMES.has(location.hostname)) return false;
  const response = await fetchImpl('/join.json');
  const { urls } = await response.json();
  if (!Array.isArray(urls) || urls.length === 0) return false;

  const image = element(document, 'img', 'code');
  image.alt = 'QR code: scan to join';
  const address = element(document, 'div', 'address');
  const pick = (i) => {
    image.src = `/join.svg?i=${i}`;
    address.textContent = urls[i].replace(/^http:\/\//, '').replace(/\/$/, '');
  };
  const hide = element(document, 'button', 'hide', 'Hide');
  hide.addEventListener('click', () => { panel.hidden = true; });
  panel.append(element(document, 'div', 'title', 'Join from another computer'), image, address);

  if (urls.length > 1) {
    const others = element(document, 'div', 'others', 'Not working? Try ');
    urls.forEach((url, i) => {
      const choice = element(document, 'button', 'choice', url.replace(/^http:\/\//, '').replace(/\/$/, ''));
      choice.addEventListener('click', () => pick(i));
      others.append(choice);
    });
    panel.append(others);
  }
  panel.append(hide);
  pick(0);
  panel.hidden = false;
  return true;
}
