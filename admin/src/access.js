// access.js — xác thực JWT Cloudflare Access (Cf-Access-Jwt-Assertion), lớp phòng thủ thứ 2 sau Access.
// Kiểm: chữ ký RS256 theo certs của team, aud = ACCESS_AUD, iss = team domain, exp/nbf, email thuộc ADMIN_EMAILS.
let cache = { at: 0, team: '', keys: [] };

const b64url = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
const json = (u) => JSON.parse(new TextDecoder().decode(u));

async function keys(team, fetchImpl) {
  if (cache.team === team && Date.now() - cache.at < 3600e3 && cache.keys.length) return cache.keys;
  const r = await fetchImpl(`https://${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('Không tải được Access certs: ' + r.status);
  const j = await r.json();
  cache = { at: Date.now(), team, keys: j.keys || [] };
  return cache.keys;
}

export async function verifyAccess(request, env, fetchImpl = fetch, now = Date.now()) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion') || (request.headers.get('Cookie') || '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/)?.[1];
  if (!token) return { ok: false, why: 'Thiếu JWT Cloudflare Access' };
  const team = String(env.ACCESS_TEAM_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!team || !env.ACCESS_AUD) return { ok: false, why: 'Chưa cấu hình ACCESS_TEAM_DOMAIN / ACCESS_AUD' };
  const parts = token.split('.'); if (parts.length !== 3) return { ok: false, why: 'JWT sai dạng' };
  let hdr, pl; try { hdr = json(b64url(parts[0])); pl = json(b64url(parts[1])); } catch { return { ok: false, why: 'JWT không đọc được' }; }
  if (hdr.alg !== 'RS256') return { ok: false, why: 'alg không hợp lệ' };
  const ks = await keys(team, fetchImpl);
  let jwk = ks.find((k) => k.kid === hdr.kid);
  if (!jwk) { cache.at = 0; jwk = (await keys(team, fetchImpl)).find((k) => k.kid === hdr.kid); }
  if (!jwk) return { ok: false, why: 'kid không khớp' };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!good) return { ok: false, why: 'Chữ ký sai' };
  const t = Math.floor(now / 1000);
  if (pl.exp && t > pl.exp + 60) return { ok: false, why: 'JWT hết hạn' };
  if (pl.nbf && t < pl.nbf - 60) return { ok: false, why: 'JWT chưa hiệu lực' };
  const aud = Array.isArray(pl.aud) ? pl.aud : [pl.aud];
  if (!aud.includes(env.ACCESS_AUD)) return { ok: false, why: 'aud sai' };
  if (pl.iss !== `https://${team}`) return { ok: false, why: 'iss sai' };
  const allow = String(env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
  const email = String(pl.email || '').toLowerCase();
  if (allow.length && !allow.includes(email)) return { ok: false, why: 'Email không được phép' };
  return { ok: true, email };
}
