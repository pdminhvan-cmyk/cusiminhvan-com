import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyAccess } from '../src/access.js';

const TEAM = 'cusi.cloudflareaccess.com', AUD = 'aud123';
const enc = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'k1' };
const fetchImpl = async () => new Response(JSON.stringify({ keys: [jwk] }));
async function jwt(payload, kid = 'k1') {
  const h = enc({ alg: 'RS256', kid }), p = enc(payload);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(h + '.' + p));
  return `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
}
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ADMIN_EMAILS: 'owner@gmail.com' };
const req = (t) => new Request('https://admin.cusiminhvan.com/', { headers: t ? { 'Cf-Access-Jwt-Assertion': t } : {} });
const now = Date.now(), t = Math.floor(now / 1000);
const good = { aud: [AUD], iss: `https://${TEAM}`, email: 'Owner@gmail.com', exp: t + 3600, iat: t };

test('JWT hợp lệ', async () => { const r = await verifyAccess(req(await jwt(good)), env, fetchImpl, now); assert.equal(r.ok, true); assert.equal(r.email, 'owner@gmail.com'); });
test('thiếu JWT', async () => assert.equal((await verifyAccess(req(), env, fetchImpl, now)).ok, false));
test('aud sai', async () => assert.match((await verifyAccess(req(await jwt({ ...good, aud: ['x'] })), env, fetchImpl, now)).why, /aud/));
test('iss sai', async () => assert.match((await verifyAccess(req(await jwt({ ...good, iss: 'https://evil.cloudflareaccess.com' })), env, fetchImpl, now)).why, /iss/));
test('hết hạn', async () => assert.match((await verifyAccess(req(await jwt({ ...good, exp: t - 3600 })), env, fetchImpl, now)).why, /hết hạn/));
test('email ngoài danh sách', async () => assert.match((await verifyAccess(req(await jwt({ ...good, email: 'x@gmail.com' })), env, fetchImpl, now)).why, /Email/));
test('chữ ký bị sửa', async () => {
  const tok = await jwt(good); const [h, , s] = tok.split('.');
  assert.match((await verifyAccess(req(`${h}.${enc({ ...good, email: 'owner@gmail.com', exp: t + 99999 })}.${s}`), env, fetchImpl, now)).why, /Chữ ký/);
});
test('alg none bị từ chối', async () => assert.equal((await verifyAccess(req(`${enc({ alg: 'none' })}.${enc(good)}.`), env, fetchImpl, now)).ok, false));
