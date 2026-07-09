/**
 * Admin authentication. Two modes (env.AUTH_MODE):
 *   - "jwt"    : Worker issues + verifies an HS256 token from a single admin
 *                credential (simple, works locally). POST /api/auth/login.
 *   - "access" : Cloudflare Access sits in front; we verify the injected
 *                `Cf-Access-Jwt-Assertion` against Access's public keys. No
 *                login endpoint — Access handles SSO before the app loads.
 */
import { SignJWT, jwtVerify, createRemoteJWKSet } from 'jose'

const encoder = new TextEncoder()

/* ------------------------- JWT mode ------------------------- */

export async function issueToken(env, username) {
  const secret = encoder.encode(env.JWT_SECRET)
  return new SignJWT({ sub: username, role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(secret)
}

export async function login(env, username, password) {
  if (username !== env.ADMIN_USERNAME || password !== env.ADMIN_PASSWORD) {
    return null
  }
  const access_token = await issueToken(env, username)
  return { access_token, user: { username, role: 'admin' } }
}

async function verifyJwt(env, token) {
  const secret = encoder.encode(env.JWT_SECRET)
  const { payload } = await jwtVerify(token, secret)
  return payload
}

/* ------------------------- Access mode ------------------------- */

let jwks
function getJwks(env) {
  if (!jwks) {
    jwks = createRemoteJWKSet(
      new URL(`${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`),
    )
  }
  return jwks
}

async function verifyAccess(env, token) {
  const { payload } = await jwtVerify(token, getJwks(env), {
    audience: env.ACCESS_AUD,
  })
  return payload
}

/* ------------------------- middleware ------------------------- */

// Hono middleware factory: rejects the request unless a valid admin is present.
export function requireAdmin() {
  return async (c, next) => {
    const env = c.env
    try {
      if (env.AUTH_MODE === 'access') {
        const token = c.req.header('Cf-Access-Jwt-Assertion')
        if (!token) throw new Error('missing Access assertion')
        c.set('admin', await verifyAccess(env, token))
      } else {
        const auth = c.req.header('Authorization') || ''
        const token = auth.replace(/^Bearer\s+/i, '')
        if (!token) throw new Error('missing token')
        c.set('admin', await verifyJwt(env, token))
      }
      return next()
    } catch (err) {
      return c.json({ detail: 'Unauthorized' }, 401)
    }
  }
}
