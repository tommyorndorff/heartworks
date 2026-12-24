// One place for facts about the business. Edit here, not in the pages.
export const site = {
  name: 'Heart of the Woods Works',
  shortName: 'Works',
  url: 'https://works.heartofthewoods.net',
  description:
    'Boxes, chairs and side tables built to order from solid hardwood. See finished pieces and commission your own.',
  // TODO(owner): confirm this address exists before going live.
  contactEmail: 'works@heartofthewoods.net',
  maker: 'Tommy',
  parent: { name: 'Heart of the Woods, LLC', url: 'https://heartofthewoods.net/' },
};

export const categories = [
  { id: 'boxes', label: 'Boxes', singular: 'Box' },
  { id: 'chairs', label: 'Chairs', singular: 'Chair' },
  { id: 'tables', label: 'Side tables', singular: 'Side table' },
  { id: 'other', label: 'Other pieces', singular: 'Other piece' },
] as const;

export type CategoryId = (typeof categories)[number]['id'];

export const categoryLabel = (id: string) =>
  categories.find((c) => c.id === id)?.label ?? id;
export const categorySingular = (id: string) =>
  categories.find((c) => c.id === id)?.singular ?? id;
