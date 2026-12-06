// Builds README.md from AI Game Vault's open data (https://aigamevault.com/api/export).
// Usage: node scripts/build.mjs [url-or-file]
import { readFile, writeFile } from 'node:fs/promises'

const src = process.argv[2] ?? 'https://aigamevault.com/api/export'
const data = src.startsWith('http') ? await (await fetch(src)).json() : JSON.parse(await readFile(src, 'utf8'))
const { tools, categories, engines } = data
const engineName = Object.fromEntries(engines.map(e => [e.slug, e.name]))
const slugify = s => s.toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-') // GitHub's heading anchors
const clean = s => s.replace(/\s+/g, ' ').trim().replace(/([^.!?])$/, '$1.')

function line(t) {
  const tags = []
  if (t.oss) tags.push(t.stars ? `⭐ ${t.stars}` : 'open source')
  else tags.push(t.price === 'Freemium' ? 'free tier' : t.price.toLowerCase())
  if (t.priceFrom && !t.oss) tags.push(`from ${t.priceFrom}`)
  if (t.mcp) tags.push('MCP')
  const link = t.oss && t.repo ? `https://github.com/${t.repo}` : t.url
  return `- [${t.name}](${link}) - ${clean(t.tagline)} \`${tags.join(' · ')}\` [Compare](${t.page}).`
}

const sections = categories.map((c) => {
  const list = tools.filter(t => t.category === c.slug)
  if (!list.length) return null
  const subs = [...new Set(list.map(t => t.sub ?? 'Other'))]
  const body = subs.length > 1
    ? subs.map(s => `### ${s}\n\n${list.filter(t => (t.sub ?? 'Other') === s).map(line).join('\n')}`).join('\n\n')
    : list.map(line).join('\n')
  return { c, n: list.length, md: `## ${c.name}\n\n${clean(c.blurb)} [All ${c.name.toLowerCase()} tools compared](https://aigamevault.com/category/${c.slug}).\n\n${body}` }
}).filter(Boolean)

const mcp = tools.filter(t => t.mcp)
const oss = tools.filter(t => t.oss)
const byEngine = ['godot', 'unity', 'unreal', 'blender'].filter(e => engineName[e]).map(e => `[${engineName[e]}](https://aigamevault.com/mcp-servers/${e})`).join(', ')

const readme = `# Awesome AI Game Dev [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

<a href="https://aigamevault.com"><img src="https://aigamevault.com/og-default.jpg" alt="AI Game Vault: make games with AI" width="100%"></a>

> A curated list of AI tools for making games: 3D models, pixel art, textures, animation, sound, music, voice, NPCs and coding agents.

${tools.length} tools, ${oss.length} of them open source and ${mcp.length} with an MCP server. Prices, licenses and GitHub stars are checked against each tool's own page. This list is generated from [AI Game Vault](https://aigamevault.com), where every tool has a full comparison page, and it updates itself every week.

**Legend:** \`⭐ 12k\` open source with GitHub stars · \`free tier\` hosted with a free plan · \`MCP\` has an MCP server your coding agent can drive.

## Contents

${sections.map(s => `- [${s.c.name}](#${slugify(s.c.name)})`).join('\n')}
- [MCP servers for game engines](#mcp-servers-for-game-engines)
- [Guides](#guides)

${sections.map(s => s.md).join('\n\n')}

## MCP servers for game engines

Let Claude Code, Cursor or Codex drive your engine directly. Compared by engine: ${byEngine}, [all engines](https://aigamevault.com/mcp-servers).

The servers themselves are listed under [Code agents → MCP servers](#mcp-servers). Every tool marked \`MCP\` above can also be called by an agent.

## Guides

- [How to make a game with AI](https://aigamevault.com/guides/how-to-make-a-game-with-ai) - The whole pipeline, idea to playable build.
- [Claude Code for game development](https://aigamevault.com/guides/claude-code-game-development) - Setup, engine MCP servers and prompts that work.
- [Games made with AI](https://aigamevault.com/games) - Real games with the tools and prompts their makers used.
- [Game jams that allow AI](https://aigamevault.com/jams) - Live and upcoming jams.
- [Game idea generator](https://aigamevault.com/game-idea-generator) - Roll an idea, copy it as an AI prompt.

## Contributing

Missing a tool, or a fact is out of date? [Submit it on AI Game Vault](https://aigamevault.com/submit) or open an issue here. This README is generated, so edits to it are overwritten each week; changes go into the Vault's data and land here on the next run.

Your coding agent can also search the whole list: \`claude mcp add --transport http vault https://aigamevault.com/mcp\`.
`

await writeFile('README.md', readme)
console.log(`README.md: ${tools.length} tools in ${sections.length} categories`)
