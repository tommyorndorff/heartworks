// Category filter for /work. Without this script the chips are plain links
// to /work?type=<id> and the page shows every piece.

const root = document.querySelector<HTMLElement>('[data-gallery]');

if (root) {
  const chips = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[data-type]'));
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-gallery-item]'));
  const status = root.querySelector<HTMLElement>('[data-gallery-status]');
  const empty = root.querySelector<HTMLElement>('[data-gallery-empty]');
  const emptyLabel = root.querySelector<HTMLElement>('[data-gallery-empty-label]');
  const emptyLink = root.querySelector<HTMLAnchorElement>('[data-gallery-empty-link]');
  const sampleNote = root.querySelector<HTMLElement>('[data-gallery-sample-note]');
  const known = new Set(chips.map((c) => c.dataset.type ?? ''));

  const typeFromUrl = () => {
    const type = new URLSearchParams(location.search).get('type') ?? '';
    return known.has(type) ? type : '';
  };

  const apply = (type: string, announce: boolean) => {
    let shown = 0;
    let samples = 0;
    for (const item of items) {
      const match = !type || item.dataset.category === type;
      item.hidden = !match;
      if (match) {
        shown += 1;
        if (item.dataset.placeholder === 'true') samples += 1;
      }
    }

    let active: HTMLAnchorElement | undefined;
    for (const chip of chips) {
      if ((chip.dataset.type ?? '') === type) {
        chip.setAttribute('aria-current', 'true');
        active = chip;
      } else {
        chip.removeAttribute('aria-current');
      }
    }

    const plural = active?.dataset.plural ?? 'pieces';
    const singular = active?.dataset.singular ?? 'piece';

    if (empty) empty.hidden = shown > 0;
    if (shown === 0) {
      if (emptyLabel) emptyLabel.textContent = plural;
      if (emptyLink) emptyLink.href = `/commissions?type=${encodeURIComponent(type)}#inquiry`;
    }
    if (sampleNote) sampleNote.hidden = samples === 0;

    if (status && announce) {
      if (shown === 0) status.textContent = `No ${plural} to show yet.`;
      else if (!type) status.textContent = `Showing all ${shown} ${shown === 1 ? 'piece' : 'pieces'}.`;
      else status.textContent = `Showing ${shown} ${shown === 1 ? singular : plural}.`;
    }
  };

  for (const chip of chips) {
    chip.addEventListener('click', (event) => {
      // Leave new-tab and new-window clicks alone.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const type = chip.dataset.type ?? '';
      const url = new URL(location.href);
      if (type) url.searchParams.set('type', type);
      else url.searchParams.delete('type');
      history.replaceState(history.state, '', url);
      apply(type, true);
    });
  }

  // Arriving from a link such as /work?type=boxes. Update the visible count,
  // which a screen reader reaches in reading order, so nothing is announced
  // over the page title.
  const initial = typeFromUrl();
  if (initial) apply(initial, true);
}
