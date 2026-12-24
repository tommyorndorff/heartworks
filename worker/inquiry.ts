// POST /api/inquiry: check a commission inquiry and email it to the workshop.
import { site, categories } from '../src/site';
import {
  HONEYPOT,
  TURNSTILE_FIELD,
  budgetLabel,
  clean,
  oneLine,
  typePhrase,
  validate,
  type FieldErrors,
  type InquiryData,
} from '../src/inquiry';

/** The parts of the `send_email` binding this Worker uses. */
export interface EmailBinding {
  send(message: {
    to: string;
    from: string | { email: string; name: string };
    replyTo?: string;
    subject: string;
    text: string;
  }): Promise<{ messageId: string }>;
}

export interface Env {
  /** Static site in ./dist. */
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** `send_email` binding (Cloudflare Email Service). */
  EMAIL?: EmailBinding;
  /** Where inquiries are delivered. Set as a secret or a var. */
  INQUIRY_TO?: string;
  /** The sender. Must be an address on a domain onboarded to Email Service. */
  INQUIRY_FROM?: string;
  /** Turnstile secret key. When unset, the Turnstile check is skipped. */
  TURNSTILE_SECRET?: string;
}

export type ErrorCode =
  | 'invalid'
  | 'bad_request'
  | 'bad_origin'
  | 'too_large'
  | 'unsupported_type'
  | 'verification_failed'
  | 'not_configured'
  | 'send_failed';

const MAX_BODY_BYTES = 32 * 1024;
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

type Outcome =
  | { ok: true }
  | { ok: false; status: number; code: ErrorCode; errors?: FieldErrors };

const fail = (status: number, code: ErrorCode, errors?: FieldErrors): Outcome => ({
  ok: false,
  status,
  code,
  errors,
});

export async function handleInquiry(request: Request, env: Env): Promise<Response> {
  const contentType = (request.headers.get('content-type') ?? '').toLowerCase();
  const wantsJson = contentType.startsWith('application/json');
  const isForm =
    contentType.startsWith('application/x-www-form-urlencoded') ||
    contentType.startsWith('multipart/form-data');

  const outcome: Outcome =
    wantsJson || isForm
      ? await process(request, env, wantsJson)
      : fail(415, 'unsupported_type');

  return wantsJson || !isForm ? asJson(outcome) : asRedirect(outcome, request);
}

async function process(request: Request, env: Env, isJson: boolean): Promise<Outcome> {
  // A browser always sends Origin with a POST. If it is there, it has to be this site.
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail(403, 'bad_origin');

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return fail(413, 'too_large');
  }

  let raw: Record<string, unknown>;
  try {
    raw = isJson ? await readJson(request) : await readForm(request);
  } catch (error) {
    return error instanceof TooLarge ? fail(413, 'too_large') : fail(400, 'bad_request');
  }

  // Honeypot: people never see this field. Say thanks and send nothing.
  if (typeof raw[HONEYPOT] === 'string' && raw[HONEYPOT].trim() !== '') return { ok: true };

  const data = clean(raw);
  const errors = validate(data);
  if (Object.keys(errors).length > 0) return fail(422, 'invalid', errors);

  if (!env.EMAIL || !env.INQUIRY_TO || !env.INQUIRY_FROM) {
    console.warn('Inquiry received but email is not configured (EMAIL, INQUIRY_TO, INQUIRY_FROM).');
    return fail(503, 'not_configured');
  }

  if (env.TURNSTILE_SECRET) {
    const token = typeof raw[TURNSTILE_FIELD] === 'string' ? raw[TURNSTILE_FIELD] : '';
    const human = await verifyTurnstile(token, env.TURNSTILE_SECRET, request.headers.get('cf-connecting-ip'));
    if (!human) return fail(400, 'verification_failed');
  }

  try {
    await env.EMAIL.send({
      to: env.INQUIRY_TO,
      from: { email: env.INQUIRY_FROM, name: `${site.name} website` },
      replyTo: data.email,
      subject: buildSubject(data),
      text: buildBody(data),
    });
  } catch (error) {
    // Email Service errors carry a code such as E_SENDER_NOT_VERIFIED.
    const code = (error as { code?: unknown } | null)?.code;
    console.error('Inquiry email failed to send:', code ?? '', error instanceof Error ? error.message : error);
    return fail(502, 'send_failed');
  }

  return { ok: true };
}

class TooLarge extends Error {}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new TooLarge();
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Expected a JSON object');
  }
  return parsed as Record<string, unknown>;
}

async function readForm(request: Request): Promise<Record<string, unknown>> {
  // Read as bytes first so the size limit holds even without Content-Length.
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BODY_BYTES) throw new TooLarge();
  const form = await new Response(bytes, {
    headers: { 'content-type': request.headers.get('content-type') ?? '' },
  }).formData();
  const raw: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string' && !(key in raw)) raw[key] = value;
  }
  return raw;
}

async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  // Tokens are at most 2048 characters.
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set('remoteip', ip);
  try {
    const response = await fetch(SITEVERIFY, { method: 'POST', body });
    const result = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!result.success) console.warn('Turnstile rejected a token:', result['error-codes']);
    return result.success === true;
  } catch (error) {
    console.error('Turnstile check could not be completed:', error);
    return false;
  }
}

/** "Commission inquiry: side table, from Jane Doe". One line, no CR or LF. */
export function buildSubject(data: InquiryData): string {
  return oneLine(`Commission inquiry: ${typePhrase(data.type)}, from ${data.name}`).slice(0, 200);
}

export function buildBody(data: InquiryData): string {
  const given = (value: string) => value || '(not given)';
  const piece = categories.find((c) => c.id === data.type)?.singular ?? data.type;
  return [
    `A commission inquiry from the ${site.name} website.`,
    '',
    `Name:        ${data.name}`,
    `Email:       ${data.email}`,
    `Piece:       ${piece}`,
    `Rough size:  ${given(data.size)}`,
    `Wood:        ${given(data.wood)}`,
    `Budget:      ${given(budgetLabel(data.budget))}`,
    `Needed by:   ${given(data.timeline)}`,
    `Reference:   ${given(data.reference)}`,
    '',
    'What they want',
    '--------------',
    data.description,
    '',
    `Reply to this email to write back to ${data.name}.`,
    '',
  ].join('\n');
}

function asJson(outcome: Outcome): Response {
  const body = outcome.ok
    ? { ok: true }
    : { ok: false, code: outcome.code, ...(outcome.errors ? { errors: outcome.errors } : {}) };
  return Response.json(body, {
    status: outcome.ok ? 200 : outcome.status,
    headers: { 'cache-control': 'no-store' },
  });
}

/** For plain form posts (no JavaScript): always answer with a page to go to. */
function asRedirect(outcome: Outcome, request: Request): Response {
  const target = new URL(outcome.ok ? '/commissions/sent' : '/commissions', request.url);
  target.search = outcome.ok ? '' : `?error=${outcome.code}`;
  target.hash = outcome.ok ? '' : 'inquiry';
  return new Response(null, {
    status: 303,
    headers: { location: target.href, 'cache-control': 'no-store' },
  });
}
