import { test } from 'node:test';
import assert from 'node:assert/strict';
import { protectSurface } from '../../src/foundation/security-boundary.ts';
test('Pages and API deny anonymous requests and untrusted cookies before rendering', async () => {
 for (const surface of ['page', 'api'] as const) {
  let verified = false; const events: unknown[] = [];
  const gate = protectSurface({ verify: async () => { verified = true; throw Error(); }, audit: async event => { events.push(event); } });
  const response = await gate(new Request('https://lms.invalid', { headers: { Cookie: 'role=super_admin; aal=aal2' } }), surface, async () => { throw Error('Must not render'); });
  assert.equal(response.status, 401); assert.equal(verified, false); assert.equal(events.length, 1);
 }
});
test('Staff AAL1, suspended/revoked context and verification failure never reach protected handler', async () => {
 for (const context of [{ allowed: true, id: 'synthetic', staff: true, aal: 'aal1' as const }, { allowed: false, id: 'synthetic', staff: false, aal: 'aal2' as const }]) {
  const gate = protectSurface({ verify: async () => context, audit: async () => {} });
  const response = await gate(new Request('https://lms.invalid', { headers: { Authorization: 'Bearer synthetic' } }), 'api', async () => { throw Error('Must not render'); });
  assert.equal(response.status, 403);
 }
 const broken = protectSurface({ verify: async () => { throw Error('PRIVATE_TOKEN'); }, audit: async () => {} });
 const response = await broken(new Request('https://lms.invalid', { headers: { Authorization: 'Bearer synthetic' } }), 'page', async () => new Response());
 assert.equal(response.status, 503); assert.equal(await response.text(), '');
});
test('Staff AAL2 and optional student AAL1 pass with noncacheable responses; audit failure denies', async () => {
 for (const staff of [true, false]) {
  const gate = protectSurface({ verify: async () => ({ allowed: true, id: 'synthetic', staff, aal: staff ? 'aal2' : 'aal1' }), audit: async () => {} });
  const response = await gate(new Request('https://lms.invalid', { headers: { Authorization: 'Bearer synthetic' } }), 'page', async () => new Response('protected'));
  assert.equal(response.status, 200); assert.match(response.headers.get('cache-control')!, /no-store/);
 }
 const broken = protectSurface({ verify: async () => { throw Error(); }, audit: async () => { throw Error(); } });
 assert.equal((await broken(new Request('https://lms.invalid'), 'api', async () => new Response())).status, 503);
});
