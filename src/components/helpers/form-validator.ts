const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const linkedInRegex = /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/.*$/im

export const isCorrectEmailFormat = (email: string | null): boolean => {
  return !!email && emailRegex.test(email)
}

export const isCorrectLinkedInFormat = (linkedIn: string | null): boolean => {
  return !!linkedIn && linkedInRegex.test(linkedIn)
}

const linkedInPagePath = /^\/(in|company|school|showcase)\/([^/\s]+)/i

export const normalizeLinkedInPage = (input: string | null): string | null => {
  const trimmed = input?.trim() ?? ''
  if (trimmed === '' || /\s/.test(trimmed)) return null

  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`

  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return null

  const match = linkedInPagePath.exec(url.pathname)
  if (!match) return null

  return `https://www.linkedin.com/${match[1].toLowerCase()}/${match[2]}/`
}
