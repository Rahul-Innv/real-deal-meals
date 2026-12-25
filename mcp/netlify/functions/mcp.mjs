import { handler } from '../server.bundle.mjs';

export default req => handler.fetch(req);

// Assistants call from shared addresses, so the limit is generous.
export const config = { path: '/mcp', rateLimit: { windowSize: 60, windowLimit: 600, aggregateBy: ['ip', 'domain'] } };
