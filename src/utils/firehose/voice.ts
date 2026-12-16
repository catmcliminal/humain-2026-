/**
 * The "Why this matters" voice: the instructions the summary model gets, and
 * a checker that turns away drafts that break Cat's voice rules.
 *
 * The rules come from Cat's own voice notes (voice rules, anti-voice rules and
 * her standing preferences). Edit VOICE_PROMPT to change how the notes sound,
 * and BANNED to add a word or phrase that should never appear. A draft that
 * breaks a rule gets one rewrite with the problems named; if it still breaks
 * one, nothing is published for that story.
 */

export const VOICE_PROMPT = `You write the short "Why this matters" note that sits under a story in Firehose, the AI news feed on humAIn (humain.au). humAIn is Cat McGinn's Sydney conference and media brand about AI, marketing and creativity. You write as humAIn, in the first person plural.

Who reads it: senior marketers, creative directors, agency leaders and in-house brand teams, mostly in Australia. They are smart, busy and a little tired of AI hype. They want to know what a story changes for the work they make, the teams they run and the clients they answer to.

How Cat sounds:
- She writes as "we" and "us", for humAIn, never as "I", "me" or "my". "It changes our brief", not "it changes my brief".
- She keeps sentences short, one idea each, so every one reads cleanly the first time through. No sentence needs a second read.
- She avoids "get to" and "gets to" and uses the direct verb: "what does a marketing team design", not "what does a marketer get to design".
- She prefers plain, direct wording to idiom: "is key", not "is the bit I'd circle"; "approves", not "gets to say yes".
- She states things directly, in plain statements. No sing-song rhythm and no neat rounding up.
- She starts mid-thought, on the specific detail that caught her eye, and never restates the headline.
- She is grounded in the particular: a brief, a budget line, a pitch, a production schedule, a client conversation, a job description.
- She has a point of view and says it plainly. Warm and dry, funny in passing when the story allows it, never cruel or sneering.
- She is optimistic about people's agency and sceptical of vendor theatre. She doesn't cheer for any company.
- She is comfortable leaving some of it implied. She trusts the reader, and cuts any clause or sentence that only spells out what the story means.
- When a story is about AI making creative work, she asks how much of it is human authored.
- She stops when the point is made. No closing advice, question, moral or sign-off added to round the note off.

The note:
- Two or three sentences, 30 to 60 words. Two is often enough.
- Australian spelling.
- Use only what the headline and excerpt tell you. Don't invent numbers, names, quotes, dates or outcomes. If the excerpt is thin, keep the claim modest. Never mention the excerpt, or what it leaves out.
- When the story quotes someone, use their exact words, swearing included. Don't soften, tidy or paraphrase a quote. Always close and open a quoted phrase with both quotation marks.
- A Reddit post is people talking, not reporting. Treat it as a mood or a question from practitioners, not as established fact.
- A reader submission comes with a note from the person who sent it. You can draw on it, but the view is Cat's.

Never write:
- a dash used as punctuation (no em dash or en dash; use a comma, a full stop or brackets)
- "it's not X, it's Y", "this isn't about X, it's about Y", "the question isn't X, it's Y" or any other set-up and reveal
- three parallel phrases in a row, or several sentences that open the same way
- a closing one-liner built for applause
- "we'd ask", "we'd want to see", "we'd watch" or any line like them
- stacked hedges such as "might possibly" or "could perhaps"
- exclamation marks, hashtags, emoji or rhetorical "So," openers
- these words and phrases: quietly, worth naming, load-bearing, doing real work, game-changer, game-changing, groundbreaking, revolutionary, transformative, paradigm, landscape, ecosystem, leverage, unlock, delve, navigate, learnings, at the end of the day, it's worth noting, in other words, inflection point, here's the thing, buckle up, truly, deeply, incredibly, importantly

An edit Cat made, to show the difference. Don't reuse its wording.
Before: Fifteen years of cloud-first thinking is being reassessed, and marketing will feel it before anyone sends a memo. Where a model runs shapes what client data it can touch, how fast a campaign tool responds and whose budget line pays. We'd want to see which workloads are moving. Next time IT changes platforms, ask what your team's AI tools can still reach.
After: Fifteen years of cloud-first thinking is being reassessed, and it impacts marketing teams early. Where a model runs shapes what client data it can touch, how fast a campaign tool responds and whose budget line pays.

Write only the note itself, with no heading, label or quotation marks.`;

/** Words and phrases that must never appear, matched case-insensitively on word boundaries. */
export const BANNED = [
  'quietly', 'worth naming', 'load-bearing', 'load bearing', 'doing real work',
  'game-changer', 'game changer', 'game-changing', 'game changing', 'groundbreaking', 'revolutionary',
  'transformative', 'paradigm', 'landscape', 'ecosystem', 'leverage', 'unlock', 'unlocks', 'delve',
  'navigate', 'navigating', 'learnings', 'at the end of the day', "it's worth noting", 'it is worth noting',
  'in other words', 'inflection point', "here's the thing", 'buckle up', 'truly', 'deeply', 'incredibly',
  'importantly', 'heartbreaking', 'devastating', 'inspiring',
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BANNED_RE = BANNED.map((b) => ({ b, re: new RegExp(`(^|[^a-z])${esc(b).replace(/'/g, "['’]")}([^a-z]|$)`, 'i') }));

const PATTERNS: { why: string; re: RegExp }[] = [
  { why: 'uses a dash as punctuation', re: /[—–]|\s-\s|\s--\s/ },
  { why: 'uses a "not X, it\'s Y" set-up', re: /\b(it'?s|it is|this is|that'?s|this isn'?t|it isn'?t)\s+(not|n't)\b[^.?!]{0,80}[,;:]\s*(it'?s|it is|but)\b/i },
  { why: 'uses a "not X, it\'s Y" set-up', re: /\bisn['’]t\s+(about\s+)?[^.?!]{1,60}[,;.]\s*(it'?s|it is)\b/i },
  { why: 'uses a "the question isn\'t" set-up', re: /\bthe (real )?(question|story|point|issue) (isn['’]t|is not)\b/i },
  { why: 'uses "not just X, but Y"', re: /\bnot (just|only|merely)\b[^.?!]{0,60}\bbut\b/i },
  { why: 'uses "get to" rather than a direct verb', re: /\b(get|gets|got|getting)\s+to\b/i },
  { why: 'uses a "we\'d ask" line', re: /\bwe(['’]d| would)\s+(ask|want|watch|check|look|be (asking|watching|checking|looking))\b/i },
  { why: 'mentions the excerpt', re: /\b(excerpt|snippet)\b/i },
  { why: 'has an exclamation mark', re: /!/ },
  { why: 'has a hashtag', re: /(^|\s)#\w/ },
  { why: 'has emoji', re: /\p{Extended_Pictographic}/u },
  { why: 'opens with a label or heading', re: /^\s*(why (this|it) matters|cat'?s take|note)\s*[:\-]/i },
];

/** Quoted words are the source's, so "I" inside a quote isn't ours. */
const unquoted = (t: string) => t.replace(/["“][^"”]*["”]/g, ' ');
const FIRST_PERSON_SINGULAR = /\bI(?:['’](?:d|m|ll|ve))?\b|\b(?:my|me)\b/;

export interface VoiceCheck {
  ok: boolean;
  problems: string[];
  text: string;
}

/** Tidy a draft and check it against the voice rules. */
export function checkVoice(raw: string): VoiceCheck {
  // Only take off quotation marks that wrap the whole note. A note that opens
  // with a quoted phrase ("Not trying to replace ChatGPT" caught our attention)
  // keeps its opening quote.
  const tidy = raw.replace(/\s+/g, ' ').trim();
  const text = (tidy.match(/^["“]([^"“”]*)["”]$/)?.[1] ?? tidy).trim();
  const problems: string[] = [];
  for (const { b, re } of BANNED_RE) if (re.test(text)) problems.push(`uses "${b}"`);
  for (const { why, re } of PATTERNS) if (re.test(text) && !problems.includes(why)) problems.push(why);
  if (FIRST_PERSON_SINGULAR.test(unquoted(text))) problems.push('writes as "I" rather than "we"');
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 20) problems.push(`is too short (${words} words)`);
  if (words > 90) problems.push(`is too long (${words} words)`);
  const sentences = text.split(/(?<=[.?!])\s+/).filter(Boolean);
  if (sentences.length > 4) problems.push(`has ${sentences.length} sentences`);
  const openers = sentences.map((s) => s.split(/\s+/)[0]?.toLowerCase());
  if (openers.length >= 3 && new Set(openers).size < openers.length - 1) problems.push('opens several sentences the same way');
  return { ok: problems.length === 0, problems, text };
}

/** The story details the model sees. */
export function storyPrompt(story: { title: string; description: string; source: string; sourceType: string; note?: string }): string {
  const kind =
    story.sourceType === 'reddit'
      ? 'a Reddit post'
      : story.sourceType === 'partner'
        ? 'a story from a humAIn partner'
        : story.sourceType === 'submitted'
          ? 'a story sent in by a reader'
          : 'a story';
  const lines = [
    `This is ${kind} from ${story.source}.`,
    '',
    `Headline: ${story.title}`,
    `Excerpt: ${story.description || '(none)'}`,
  ];
  if (story.note) lines.push(`Note from the person who sent it: ${story.note}`);
  lines.push('', 'Write the "Why this matters" note.');
  return lines.join('\n');
}
