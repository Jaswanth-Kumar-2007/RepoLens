import crypto from 'node:crypto'

const secret = process.env.SESSION_SECRET || 'repolens-local-development-secret'
const b64 = (value) => Buffer.from(value).toString('base64url')
export function signSession(payload) { const body = b64(JSON.stringify(payload)); return `${body}.${b64(crypto.createHmac('sha256', secret).update(body).digest())}` }
export function readSession(request) { const token = (request.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('repolens_session='))?.split('=')[1]; if (!token) return null; const [body, signature] = token.split('.'); if (!body || !signature) return null; const expected = b64(crypto.createHmac('sha256', secret).update(body).digest()); if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null; try { const value = JSON.parse(Buffer.from(body, 'base64url').toString()); return value.exp > Date.now() ? value : null } catch { return null } }
export function sessionCookie(payload) {
  // Vercel and Render are different sites, so production needs a cross-site cookie.
  const crossSite = (process.env.WEB_ORIGIN || '').startsWith('https://')
  return `repolens_session=${signSession(payload)}; HttpOnly; SameSite=${crossSite ? 'None' : 'Lax'};${crossSite ? ' Secure;' : ''} Path=/; Max-Age=604800`
}
export function oauthStateCookie(state) {
  const crossSite = (process.env.WEB_ORIGIN || '').startsWith('https://')
  return `repolens_oauth_state=${signSession({ state, exp: Date.now() + 10 * 60 * 1000 })}; HttpOnly; SameSite=Lax;${crossSite ? ' Secure;' : ''} Path=/api/auth; Max-Age=600`
}
export function readOAuthState(request) {
  const token = (request.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('repolens_oauth_state='))?.split('=')[1]
  if (!token) return null
  const [body, signature] = token.split('.')
  if (!body || !signature) return null
  const expected = b64(crypto.createHmac('sha256', secret).update(body).digest())
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try { const value = JSON.parse(Buffer.from(body, 'base64url').toString()); return value.exp > Date.now() ? value : null } catch { return null }
}
export function clearOAuthStateCookie() { return 'repolens_oauth_state=; HttpOnly; SameSite=Lax; Path=/api/auth; Max-Age=0' }
export function clearSessionCookie() {
  const crossSite = (process.env.WEB_ORIGIN || '').startsWith('https://')
  return `repolens_session=; HttpOnly; SameSite=${crossSite ? 'None' : 'Lax'};${crossSite ? ' Secure;' : ''} Path=/; Max-Age=0`
}
