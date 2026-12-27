export type ArticleSource = { href: string; label: string }

const LINK_LINE = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/

const PUBLISHERS: Record<string, string> = {
  "pmc.ncbi.nlm.nih.gov": "PubMed Central",
  "nist.gov": "NIST",
  "pbs.org": "PBS",
  "bbc.com": "BBC",
  "techcrunch.com": "TechCrunch",
  "smithsonianmag.com": "Smithsonian Magazine",
}

function sourceLabel(label: string, href: string): string {
  // VoSuite writes this same label for every factual source, so name the publisher instead
  if (label !== "Verified supporting source") return label
  const host = new URL(href).hostname.replace(/^www\./, "")
  return PUBLISHERS[host] ?? host
}

/** Splits the links that end a VoSuite article from its text, so they can sit under their own heading. */
export function splitSources(markdown: string): { text: string; sources: ArticleSource[] } {
  const blocks = markdown.trim().split(/\n{2,}/)
  const sources: ArticleSource[] = []
  while (blocks.length) {
    const match = LINK_LINE.exec(blocks[blocks.length - 1].trim())
    if (!match) break
    sources.unshift({ href: match[2], label: sourceLabel(match[1], match[2]) })
    blocks.pop()
  }
  return { text: blocks.join("\n\n"), sources }
}
