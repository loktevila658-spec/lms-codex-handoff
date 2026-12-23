import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMfaClient } from '../../src/foundation/mfa-client.ts';
test('MFA enrollment requires live DB bootstrap and never follows a redirect', async () => {
 let count=0;
 const client=createMfaClient('https://synthetic.invalid','synthetic',async (_url, init) => { count++; assert.equal(init?.redirect,'error'); return Response.json({allowed:false}); });
 await assert.rejects(client.enroll('synthetic'), /MFA_FORBIDDEN/); assert.equal(count,1);
});
test('MFA rejects path injection and malformed codes without provider requests', async () => {
 const client=createMfaClient('https://synthetic.invalid','synthetic',async () => { throw Error('Must not call'); });
 await assert.rejects(client.challenge('synthetic','../admin'),/MFA_INPUT/);
 await assert.rejects(client.verify('synthetic','bad','bad','123'),/MFA_INPUT/);
});
test('MFA transport failures do not expose credentials or response messages', async () => {
 const client=createMfaClient('https://synthetic.invalid','synthetic',async () => { throw Error('PRIVATE_TOKEN'); });
 await assert.rejects(client.enroll('synthetic'), error => error instanceof Error && error.message==='MFA_PROVIDER');
});
