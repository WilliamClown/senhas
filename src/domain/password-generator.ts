const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%&*+-_=?'
const ALL = `${LOWER}${UPPER}${DIGITS}${SYMBOLS}`

function pick(alphabet: string): string {
  const bytes = new Uint32Array(1)
  crypto.getRandomValues(bytes)
  return alphabet[bytes[0] % alphabet.length] ?? alphabet[0]
}

export function generatePassword(length = 20): string {
  const size = Math.min(64, Math.max(12, length))
  const chars = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(SYMBOLS)]
  while (chars.length < size) {
    chars.push(pick(ALL))
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const bytes = new Uint32Array(1)
    crypto.getRandomValues(bytes)
    const j = bytes[0] % (i + 1)
    const current = chars[i]
    const swap = chars[j]
    if (current === undefined || swap === undefined) continue
    chars[i] = swap
    chars[j] = current
  }

  return chars.join('')
}
