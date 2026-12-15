/**
 * Firehose: sources, topics and scoring weights.
 *
 * Carried over unchanged from the standalone Firehose app
 * (github.com/catmcliminal/firehose, src/App.jsx, June 2026). Change a source's
 * tier here to move it up or down the feed; add or remove a feed by editing the
 * SOURCES list. Everything else reads from this file.
 */

export type SourceType = 'substack' | 'publication' | 'reddit';
export interface Source {
  id: string;
  name: string;
  url: string;
  type: SourceType;
  tier: 1 | 2 | 3 | 4;
  alwaysAI?: boolean;
}
export interface Topic {
  id: string;
  label: string;
  keywords: string[];
}

export const SOURCES: Source[] = [
  { id: 'abi',         name: 'How Not To Use AI',       url: 'https://abiawomosu.substack.com/feed',                                      type: 'substack',    tier: 3, alwaysAI: true },
  { id: 'tut',         name: 'Time Under Tension',       url: 'https://timeundertension.substack.com/feed',                                type: 'substack',    tier: 3, alwaysAI: true },
  { id: 'ruben',       name: 'How to AI',                url: 'https://ruben.substack.com/feed',                                           type: 'substack',    tier: 3, alwaysAI: true },
  { id: 'aigov',       name: 'AI Governance',            url: 'https://aigovernancelead.substack.com/feed',                                type: 'substack',    tier: 3, alwaysAI: true },
  { id: 'liminal',     name: 'L1M1NAL',                  url: 'https://l1m1nal.substack.com/feed',                                         type: 'substack',    tier: 3, alwaysAI: true },
  { id: 'profg',       name: 'Prof G Media',             url: 'https://www.profgmedia.com/feed',                                           type: 'publication', tier: 2 },
  { id: 'platformer',  name: 'Platformer',               url: 'https://www.platformer.news/rss/',                                          type: 'publication', tier: 2 },
  { id: 'mittr',       name: 'MIT Tech Review',          url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed',       type: 'publication', tier: 1 },
  { id: 'adweek',      name: 'Adweek',                   url: 'https://www.adweek.com/category/artificial-intelligence/feed',              type: 'publication', tier: 2 },
  { id: 'drum',        name: 'The Drum',                 url: 'https://www.thedrum.com/rss/news',                                          type: 'publication', tier: 2 },
  { id: 'mumbrella',   name: 'Mumbrella',                url: 'https://mumbrella.com.au/feed/news',                                         type: 'publication', tier: 3 },
  { id: 'mdive',       name: 'Marketing Dive',           url: 'https://www.marketingdive.com/feeds/news',                                  type: 'publication', tier: 2 },
  { id: 'verge',       name: 'The Verge',                url: 'https://www.theverge.com/rss/index.xml',                                   type: 'publication', tier: 1 },
  { id: 'wired',       name: 'Wired',                    url: 'https://www.wired.com/feed/rss',                                            type: 'publication', tier: 1 },
  { id: 'adnews',      name: 'AdNews',                   url: 'https://www.adnews.com.au/feed',                                            type: 'publication', tier: 3 },
  { id: 'rartificial', name: 'r/artificial',             url: 'https://www.reddit.com/r/artificial/hot.rss',                                  type: 'reddit',      tier: 4, alwaysAI: true },
  { id: 'rml',         name: 'r/MachineLearning',        url: 'https://www.reddit.com/r/MachineLearning/hot.rss',                             type: 'reddit',      tier: 4, alwaysAI: true },
  { id: 'rchatgpt',    name: 'r/ChatGPT',                url: 'https://www.reddit.com/r/ChatGPT/hot.rss',                                     type: 'reddit',      tier: 4, alwaysAI: true },
  { id: 'raiart',      name: 'r/AIArt',                  url: 'https://www.reddit.com/r/AIArt/hot.rss',                                       type: 'reddit',      tier: 4, alwaysAI: true },
  { id: 'rmarketing',  name: 'r/marketing',              url: 'https://www.reddit.com/r/marketing/hot.rss',                                   type: 'reddit',      tier: 4 },
  { id: 'ropenai',     name: 'r/OpenAI',                 url: 'https://www.reddit.com/r/OpenAI/hot.rss',                                      type: 'reddit',      tier: 4, alwaysAI: true },
]

export const TOPICS: Topic[] = [
  { id: 'all',               label: 'All',              keywords: [] },
  { id: 'ai-models',         label: 'AI Models',        keywords: ['gpt', 'claude', 'gemini', 'llm', 'large language model', 'openai', 'anthropic', 'mistral', 'llama', 'deepseek', 'foundation model', 'chatgpt', 'copilot', 'grok', 'model release', 'benchmark'] },
  { id: 'personal-agents',    label: 'Personal Agents',  keywords: ['personal agent', 'personal assistant', 'ai agent', 'agents', 'agentic', 'assistant', 'agent mode', 'computer use', 'siri', 'alexa'] },
  { id: 'agentic-commerce',  label: 'Agentic Commerce', keywords: ['agentic commerce', 'agentic checkout', 'shopping agent', 'shopping assistant', 'ai shopping', 'checkout', 'commerce', 'ecommerce', 'e-commerce', 'retail', 'shopping', 'payments', 'stripe', 'shopify', 'paypal', 'mastercard'] },
  { id: 'ai-marketing',      label: 'AI & Marketing',   keywords: ['marketing', 'advertising', 'brand', 'campaign', 'agency', 'media buy', 'programmatic', 'adtech', 'martech', 'content marketing', 'personalisation', 'personalization', 'audience', 'consumer', 'ad creative'] },
  { id: 'creative-ai',       label: 'Creative x AI',    keywords: ['creative', 'design', 'art', 'image generation', 'midjourney', 'stable diffusion', 'dall-e', 'music', 'video generation', 'generative art', 'creativity', 'adobe', 'figma', 'visual', 'filmmaker', 'writer', 'artist'] },
  { id: 'ai-infrastructure', label: 'AI Infrastructure',keywords: ['infrastructure', 'compute', 'gpu', 'chip', 'nvidia', 'data center', 'cloud', 'training', 'inference', 'hardware', 'semiconductor', 'vector database', 'mlops', 'deployment', 'open source'] },
  { id: 'ai-business',       label: 'AI & Business',    keywords: ['enterprise', 'startup', 'investment', 'funding', 'revenue', 'roi', 'productivity', 'workforce', 'jobs', 'strategy', 'ceo', 'leadership', 'business', 'economy', 'layoff', 'hiring', 'valuation'] },
  { id: 'ai-policy',         label: 'AI Policy',        keywords: ['regulation', 'policy', 'governance', 'law', 'ethics', 'safety', 'risk', 'bias', 'copyright', 'government', 'eu ai act', 'legislation', 'compliance', 'responsible ai', 'alignment', 'ban'] },
  { id: 'ai-society',        label: 'AI & Society',     keywords: ['society', 'culture', 'education', 'healthcare', 'climate', 'inequality', 'future of work', 'human', 'impact', 'social', 'privacy', 'surveillance', 'democracy', 'journalism', 'media'] },
  { id: 'rogue-ai',          label: 'Rogue AI',         keywords: ['hallucination', 'fail', 'gone wrong', 'bizarre', 'weird', 'chaos', 'accident', 'unintended', 'lawsuit', 'controversy', 'backlash', 'scandal', 'deepfake', 'misinformation', 'glitch', 'outage', 'meltdown', 'error', 'disaster', 'harm', 'dangerous', 'sentient', 'sentience', 'conscious', 'consciousness', 'psychosis', 'delusion', 'delusional', 'self-aware', 'self aware', 'personhood', 'ai rights', 'feelings', 'emotions', 'existential risk', 'dangerous ai', 'ai threat', 'superintelligence', 'manipulat', 'deceiv', 'lied', 'lying', 'gaslighting', 'breakdown', 'refused', 'threatening', 'creepy', 'disturbing', 'unsettling', 'alarming'] },
]

export const AI_KEYWORDS = [
  'ai', 'artificial intelligence', 'machine learning', 'generative', 'chatgpt',
  'openai', 'llm', 'large language model', 'deep learning', 'automation',
  'claude', 'gemini', 'copilot', 'midjourney', 'stable diffusion', 'neural',
  'gpt', 'anthropic', 'agentic', 'prompt', 'deepseek', 'llama', 'mistral',
  'foundation model', 'diffusion model', 'transformer',
]

/** Points added for each source tier. Unknown sources score 5. */
export const TIER_SCORES: Record<number, number> = { 1: 60, 2: 40, 3: 20, 4: 4 };
/** Points added or taken away when the curator weights a story up or down. */
export const WEIGHT_BOOST = 50;
/** Reddit can be at most this share of the main feed (Gems are exempt). */
export const REDDIT_CAP = 0.3;
/** Approved reader submissions stay in the main feed for this long. */
export const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Feed stories older than this are left out. Quiet newsletters return their
// last few posts however old, and the old app showed them all.
export const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
/** How many items to keep from each feed per refresh. */
export const MAX_ITEMS = { reddit: 5, other: 10 } as const;
/** Rogue AI shows in red with a lightning bolt, as before. */
export const ROGUE_TOPIC = 'rogue-ai';

/**
 * How often Firehose refreshes, in words, for the page. The schedule itself is
 * the one `schedule` line in netlify/functions/firehose-refresh.mts: change
 * both together.
 */
export const REFRESH_LABEL = 'refreshed every morning';
