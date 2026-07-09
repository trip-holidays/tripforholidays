/**
 * KV read-through cache. Public reads hit KV first; on miss we compute, store,
 * and return. Every admin write purges the affected collection so the next read
 * repopulates with fresh data.
 */

const versionKey = '_meta:content_version'

async function getVersion(env) {
  return (await env.CONTENT_CACHE.get(versionKey)) || '0'
}

// Cache key is namespaced by content version so a global bump invalidates all.
function keyFor(version, name) {
  return `v${version}:${name}`
}

export async function cached(env, name, producer) {
  const ttl = Number(env.CACHE_TTL_SECONDS || 300)
  const version = await getVersion(env)
  const key = keyFor(version, name)

  const hit = await env.CONTENT_CACHE.get(key)
  if (hit !== null) {
    return { data: JSON.parse(hit), cache: 'HIT' }
  }
  const data = await producer()
  await env.CONTENT_CACHE.put(key, JSON.stringify(data), { expirationTtl: ttl })
  return { data, cache: 'MISS' }
}

// Purge everything by bumping the version (cheap + atomic-ish).
export async function purgeAll(env) {
  const next = String(Number(await getVersion(env)) + 1)
  await env.CONTENT_CACHE.put(versionKey, next)
}
