// Progressive enhancement for the commission inquiry form.
// Without this script the form still posts to /api/inquiry and the Worker
// answers with a redirect.
import {
  TURNSTILE_FIELD,
  budgetLabel,
  clean,
  fieldNames,
  maxLength,
  oneLine,
  typePhrase,
  validate,
  validateField,
  type FieldCode,
  type FieldErrors,
  type FieldName,
  type InquiryData,
} from '../inquiry';
import { categories } from '../site';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const labels: Record<FieldName, string> = {
  name: 'Your name',
  email: 'Email',
  type: 'What would you like made',
  description: 'Describe the piece',
  size: 'Rough size',
  wood: 'Wood',
  budget: 'Budget',
  timeline: 'Needed by',
  reference: 'Link',
};

function fieldMessage(field: FieldName, code: FieldCode): string {
  if (code === 'too_long') return `Shorten this to ${maxLength[field].toLocaleString('en-US')} characters or fewer.`;
  if (code === 'invalid_email') return 'Enter an email address in the form name@example.com.';
  if (code === 'invalid_url') return 'Enter a full web address such as https://example.com/photo, or leave this empty.';
  if (code === 'invalid_choice') return 'Choose one of the options in the list.';
  switch (field) {
    case 'name': return 'Enter your name.';
    case 'email': return 'Enter your email address so I can reply.';
    case 'type': return 'Choose what you would like made.';
    case 'description': return 'Describe the piece you have in mind. A sentence or two is enough.';
    default: return 'Fill in this field.';
  }
}

/** Form-level failures: what happened, what to do, and whether to offer email. */
const failures: Record<string, { text: string; offerEmail: boolean }> = {
  invalid: { text: 'The inquiry was not sent because some details were missing or not valid. Check your name, email, the type of piece and the description, then send it again.', offerEmail: false },
  verification_failed: { text: 'The inquiry was not sent because the spam check did not pass. Wait for the check above the button to finish, then send it again.', offerEmail: true },
  too_large: { text: 'The inquiry was not sent because it is longer than the form accepts. Shorten the description and send it again.', offerEmail: false },
  not_configured: { text: 'This form is not connected to my inbox yet, so the inquiry was not sent. Email it to me instead.', offerEmail: true },
  send_failed: { text: 'The inquiry reached the site but the email to me did not go out. Send it again in a minute, or email it to me instead.', offerEmail: true },
  network: { text: 'The inquiry was not sent because the site could not be reached. Check your connection and send it again, or email it to me instead.', offerEmail: true },
  unknown: { text: 'The inquiry was not sent because of a fault on the site. Send it again, or email it to me instead.', offerEmail: true },
};

declare global {
  interface Window {
    turnstile?: { reset: (widget?: string | HTMLElement) => void };
  }
}

function setUp(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('[data-form]');
  const summary = root.querySelector<HTMLElement>('[data-summary]');
  const notice = root.querySelector<HTMLElement>('[data-notice]');
  const sent = root.querySelector<HTMLElement>('[data-sent]');
  const button = root.querySelector<HTMLButtonElement>('[data-submit]');
  if (!form || !summary || !notice || !sent || !button) return;

  const contact = root.dataset.contact ?? '';
  const idleLabel = button.textContent ?? 'Send inquiry';
  let submitted = false;
  let sending = false;
  let shown: FieldErrors = {};

  const control = (field: FieldName) => form.elements.namedItem(field) as Control | null;

  // The script does its own checking, with messages next to each field.
  form.noValidate = true;

  const read = (): { raw: Record<string, unknown>; data: InquiryData } => {
    const raw: Record<string, unknown> = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value === 'string') raw[key] = value;
    });
    return { raw, data: clean(raw) };
  };

  function showField(field: FieldName, code: FieldCode | undefined) {
    const el = control(field);
    const message = document.getElementById(`iq-${field}-error`);
    if (!el || !message) return;
    if (code) {
      shown[field] = code;
      el.setAttribute('aria-invalid', 'true');
      message.textContent = fieldMessage(field, code);
      message.hidden = false;
    } else {
      delete shown[field];
      el.removeAttribute('aria-invalid');
      message.textContent = '';
      message.hidden = true;
    }
  }

  function showSummary() {
    const fields = fieldNames.filter((f) => shown[f]);
    summary!.replaceChildren();
    summary!.hidden = fields.length === 0;
    if (fields.length === 0) return;

    const lead = document.createElement('p');
    lead.textContent =
      fields.length === 1
        ? 'One thing needs fixing before this can be sent.'
        : `${fields.length} things need fixing before this can be sent.`;
    const list = document.createElement('ul');
    for (const field of fields) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#iq-${field}`;
      link.textContent = `${labels[field]}: ${fieldMessage(field, shown[field]!)}`;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        control(field)?.focus();
      });
      item.append(link);
      list.append(item);
    }
    summary!.append(lead, list);
  }

  function showErrors(errors: FieldErrors, focusFirst: boolean) {
    for (const field of fieldNames) showField(field, errors[field]);
    showSummary();
    if (focusFirst) {
      const first = fieldNames.find((f) => errors[f]);
      if (first) control(first)?.focus();
    }
  }

  function mailto(data: InquiryData): string {
    const subject = oneLine(
      `Commission inquiry${data.type ? `: ${typePhrase(data.type)}` : ''}${data.name ? `, from ${data.name}` : ''}`,
    );
    const lines: [string, string][] = [
      ['Name', data.name],
      ['Piece', categories.find((c) => c.id === data.type)?.singular ?? ''],
      ['Rough size', data.size],
      ['Wood', data.wood],
      ['Budget', budgetLabel(data.budget)],
      ['Needed by', data.timeline],
      ['Link', data.reference],
    ];
    const body = [
      ...lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
      '',
      // Mail apps refuse very long links, so keep the body to a sensible size.
      data.description.slice(0, 1400),
    ].join('\n');
    return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function showNotice(code: string, data: InquiryData | null, focus: boolean) {
    const failure = (Object.hasOwn(failures, code) ? failures[code] : undefined) ?? failures.unknown!;
    const text = document.createElement('p');
    text.textContent = failure.text;
    notice!.replaceChildren(text);
    if (failure.offerEmail && contact) {
      const line = document.createElement('p');
      const link = document.createElement('a');
      const filled = data && (data.description || data.name);
      link.href = filled ? mailto(data) : `mailto:${contact}`;
      link.textContent = filled ? `Open an email to ${contact} with these details filled in` : `Email ${contact}`;
      line.append(link);
      notice!.append(line);
    }
    notice!.hidden = false;
    if (focus) notice!.focus();
  }

  const hideNotice = () => {
    notice.hidden = true;
    notice.replaceChildren();
  };

  function setSending(on: boolean) {
    sending = on;
    // aria-disabled keeps the button focusable, so keyboard focus is not lost mid-send.
    button!.setAttribute('aria-disabled', String(on));
    button!.textContent = on ? 'Sending…' : idleLabel;
    form!.setAttribute('aria-busy', String(on));
  }

  function showSent(email: string) {
    const to = sent!.querySelector('[data-sent-to]');
    if (to && email) to.textContent = ` to ${email}`;
    form!.remove();
    hideNotice();
    sent!.hidden = false;
    sent!.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    submitted = true;
    hideNotice();

    const { raw, data } = read();
    const errors = validate(data);
    if (Object.keys(errors).length > 0) {
      showErrors(errors, true);
      return;
    }
    showErrors({}, false);
    setSending(true);

    let status = 0;
    let result: { ok?: boolean; code?: string; errors?: FieldErrors } = {};
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ...raw, ...data }),
      });
      status = response.status;
      result = await response.json();
    } catch {
      // No connection, or an answer that is not JSON (status stays set in that case).
      result = { ok: false, code: status ? 'unknown' : 'network' };
    }
    setSending(false);

    if (result.ok) {
      showSent(data.email);
      return;
    }
    // A Turnstile token can be used once. Get a fresh one for the next try.
    if (raw[TURNSTILE_FIELD] !== undefined) window.turnstile?.reset();

    if (result.code === 'invalid' && result.errors && Object.keys(result.errors).length > 0) {
      showErrors(result.errors, true);
      return;
    }
    showNotice(result.code ?? 'unknown', data, true);
  });

  // After the first attempt, check each field as the visitor leaves it,
  // and clear a message as soon as the field is put right.
  const recheck = (target: EventTarget | null, onlyIfShown: boolean) => {
    const name = (target as Control | null)?.name as FieldName | undefined;
    if (!submitted || !name || !fieldNames.includes(name)) return;
    if (onlyIfShown && !shown[name]) return;
    showField(name, validateField(name, read().data));
    showSummary();
  };
  form.addEventListener('focusout', (event) => recheck(event.target, false));
  form.addEventListener('input', (event) => recheck(event.target, true));
  form.addEventListener('change', (event) => recheck(event.target, true));

  // Links from piece pages: /commissions?piece=Tea%20box&type=boxes#inquiry
  const params = new URLSearchParams(location.search);
  const type = (params.get('type') ?? '').toLowerCase();
  const category = categories.find(
    (c) => c.id === type || c.label.toLowerCase() === type || c.singular.toLowerCase() === type,
  );
  const typeControl = control('type');
  if (category && typeControl && !typeControl.value) typeControl.value = category.id;

  const piece = oneLine(params.get('piece') ?? '').slice(0, 120);
  const description = control('description');
  if (piece && description && !description.value) description.value = `Something like the ${piece}.\n\n`;

  // A plain form post that failed comes back as /commissions?error=<code>#inquiry.
  const error = params.get('error');
  if (error) {
    showNotice(error, null, false);
    params.delete('error');
    const query = params.toString();
    history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  }
}

document.querySelectorAll<HTMLElement>('[data-inquiry]').forEach(setUp);
