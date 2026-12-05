export const minMinutes = 1
export const maxMinutes = 180
export const maxDomains = 100

export function parseDomains(input) {
  const domains = new Set()
  for (const token of input.trim().split(/[\s,;]+/).filter(Boolean)) {
    try {
      const url = new URL(token.includes('://') ? token : 'https://' + token)
      const domain = url.hostname.replace(/\.$/, '')
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        !domain.includes('.') || !domain.split('.').every(label => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))) {
        throw new Error()
      }
      domains.add(domain)
    } catch {
      return { domains: [], error: 'invalidDomain' }
    }
  }
  if (!domains.size || domains.size > maxDomains) return { domains: [], error: 'domainCount' }
  return { domains: [...domains] }
}

export function buildRules(domains) {
  return domains.map((domain, index) => ({
    id: index + 1,
    priority: 1,
    action: { type: 'block' },
    condition: { requestDomains: [domain], resourceTypes: ['main_frame'] },
  }))
}
