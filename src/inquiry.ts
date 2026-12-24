// Rules for the commission inquiry, shared by the form script (browser) and
// the Worker (server) so both agree on what a valid inquiry is.
import { categories } from './site';

// TODO(owner): adjust these ranges to suit what you actually build.
export const budgets = [
  { id: 'under-250', label: 'Under $250' },
  { id: '250-500', label: '$250 to $500' },
  { id: '500-1000', label: '$500 to $1,000' },
  { id: '1000-2500', label: '$1,000 to $2,500' },
  { id: 'over-2500', label: 'Over $2,500' },
  { id: 'unsure', label: 'Not sure yet' },
] as const;

export const fieldNames = [
  'name',
  'email',
  'type',
  'description',
  'size',
  'wood',
  'budget',
  'timeline',
  'reference',
] as const;
export type FieldName = (typeof fieldNames)[number];
export type InquiryData = Record<FieldName, string>;

/** The hidden field that people never see. Anything in it means a bot. */
export const HONEYPOT = 'website';
/** The field the Turnstile widget adds to the form. */
export const TURNSTILE_FIELD = 'cf-turnstile-response';

export const maxLength: Record<FieldName, number> = {
  name: 100,
  email: 254,
  type: 40,
  description: 4000,
  size: 200,
  wood: 120,
  budget: 40,
  timeline: 200,
  reference: 500,
};

const required: readonly FieldName[] = ['name', 'email', 'type', 'description'];
const multiline: readonly FieldName[] = ['description'];

export type FieldCode = 'required' | 'too_long' | 'invalid_email' | 'invalid_url' | 'invalid_choice';
export type FieldErrors = Partial<Record<FieldName, FieldCode>>;

// Deliberately simple: one @, a dot in the domain, and none of the characters
// that have meaning in an email header.
const EMAIL = /^[^\s@<>(),;:"'\\[\]]+@[^\s@<>(),;:"'\\[\]]+\.[^\s@<>(),;:"'\\[\].]{2,}$/;

/** Control characters other than tab and newline. */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Make a value safe for a single line (and so for an email header). */
export const oneLine = (value: string) =>
  value.replace(/[\r\n\t]+/g, ' ').replace(CONTROL, '').replace(/ {2,}/g, ' ').trim();

const paragraphs = (value: string) =>
  value.replace(/\r\n?/g, '\n').replace(CONTROL, '').replace(/\n{4,}/g, '\n\n\n').trim();

/**
 * Take whatever arrived and return every field as a trimmed string.
 * Nothing is cut short here: validate() reports values that are too long.
 */
export function clean(raw: Record<string, unknown>): InquiryData {
  const data = {} as InquiryData;
  for (const field of fieldNames) {
    const value = typeof raw[field] === 'string' ? (raw[field] as string) : '';
    // Bound the work done on hostile input before tidying it.
    const bounded = value.slice(0, maxLength[field] * 2 + 100);
    data[field] = multiline.includes(field) ? paragraphs(bounded) : oneLine(bounded);
  }
  // "example.com/chair" is what people paste. Treat it as a web address.
  if (data.reference && !/^[a-z][a-z0-9+.-]*:/i.test(data.reference)) {
    data.reference = `https://${data.reference}`;
  }
  return data;
}

const isWebAddress = (value: string) => {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.');
  } catch {
    return false;
  }
};

export function validateField(field: FieldName, data: InquiryData): FieldCode | undefined {
  const value = data[field];
  if (!value) return required.includes(field) ? 'required' : undefined;
  if (value.length > maxLength[field]) return 'too_long';
  if (field === 'email' && !EMAIL.test(value)) return 'invalid_email';
  if (field === 'type' && !categories.some((c) => c.id === value)) return 'invalid_choice';
  if (field === 'budget' && !budgets.some((b) => b.id === value)) return 'invalid_choice';
  if (field === 'reference' && !isWebAddress(value)) return 'invalid_url';
  return undefined;
}

export function validate(data: InquiryData): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of fieldNames) {
    const code = validateField(field, data);
    if (code) errors[field] = code;
  }
  return errors;
}

/** "side table", "box": how the piece reads in a sentence or a subject line. */
export const typePhrase = (id: string) =>
  (categories.find((c) => c.id === id)?.singular ?? 'piece').toLowerCase();

export const budgetLabel = (id: string) => budgets.find((b) => b.id === id)?.label ?? '';
