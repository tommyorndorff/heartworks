// Photo lightbox for piece pages. Each photo is a link to its full-size file
// (so it still opens without this script); here the click opens a <dialog>.

const dialog = document.querySelector<HTMLDialogElement>('dialog[data-lightbox-dialog]');
const triggers = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]'));

if (dialog && triggers.length > 0 && typeof dialog.showModal === 'function') {
  const image = dialog.querySelector<HTMLImageElement>('[data-lightbox-image]')!;
  const caption = dialog.querySelector<HTMLElement>('[data-lightbox-caption]')!;
  const counter = dialog.querySelector<HTMLElement>('[data-lightbox-counter]')!;
  const prev = dialog.querySelector<HTMLButtonElement>('[data-lightbox-prev]')!;
  const next = dialog.querySelector<HTMLButtonElement>('[data-lightbox-next]')!;
  const close = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]')!;

  const total = triggers.length;
  let index = 0;
  let opener: HTMLElement | null = null;

  const show = (i: number) => {
    index = (i + total) % total;
    const trigger = triggers[index];
    const alt = trigger.dataset.caption ?? '';
    image.src = trigger.href;
    image.alt = alt;
    caption.textContent = alt;
    counter.textContent = `Photo ${index + 1} of ${total}`;
  };

  triggers.forEach((trigger, i) => {
    trigger.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      opener = trigger;
      show(i);
      dialog.showModal();
      close.focus();
    });
  });

  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  close.addEventListener('click', () => dialog.close());

  // Escape is handled by the dialog itself.
  dialog.addEventListener('keydown', (event) => {
    if (total < 2 || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + 1);
    }
  });

  // A click on the backdrop lands on the dialog element itself.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('close', () => {
    image.removeAttribute('src');
    opener?.focus();
    opener = null;
  });
}
