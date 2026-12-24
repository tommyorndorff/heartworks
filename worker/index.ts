// The Worker only handles /api/*. Everything else is the static site in ./dist
// (see `assets.run_worker_first` in wrangler.jsonc).
import { handleInquiry, type Env } from './inquiry';

const json = (status: number, code: string, headers: Record<string, string> = {}) =>
  Response.json({ ok: false, code }, { status, headers: { 'cache-control': 'no-store', ...headers } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname.replace(/\/+$/, '');

    if (path === '/api/inquiry') {
      if (request.method !== 'POST') return json(405, 'method_not_allowed', { allow: 'POST' });
      return handleInquiry(request, env);
    }
    if (path === '/api' || path.startsWith('/api/')) return json(404, 'not_found');

    return env.ASSETS.fetch(request);
  },
};
