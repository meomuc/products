import { loadStats } from '../lib/stats.ts';

/** Công bố số liệu của bản đang chạy để lượt build sau dùng lại khi GoatCounter lỗi. */
export function GET(): Response {
  return new Response(JSON.stringify(loadStats() ?? { products: [] }), {
    headers: { 'content-type': 'application/json' },
  });
}
