function decodeBase64Url(value: string): string | null {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) {
    return null
  }

  const base64 = value.replace(/-/g, "+").replace(/_/g, "/")
  const paddedBase64 = base64.padEnd(base64.length + ((4 - base64.length % 4) % 4), "=")

  try {
    const binary = atob(paddedBase64)
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))

    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return null
  }
}

export function getTokenExpiration(token: string): number | null {
  const segments = token.split(".")

  if (segments.length !== 3) {
    return null
  }

  const decodedPayload = decodeBase64Url(segments[1])

  if (!decodedPayload) {
    return null
  }

  try {
    const payload: unknown = JSON.parse(decodedPayload)

    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      return null
    }

    const expiration = (payload as Record<string, unknown>).exp

    if (typeof expiration !== "number" || !Number.isFinite(expiration) || expiration <= 0) {
      return null
    }

    const expirationMilliseconds = expiration * 1000

    return Number.isFinite(expirationMilliseconds) ? expirationMilliseconds : null
  } catch {
    return null
  }
}

export function isTokenExpired(token: string): boolean {
  const expiration = getTokenExpiration(token)

  return expiration === null || expiration <= Date.now()
}
