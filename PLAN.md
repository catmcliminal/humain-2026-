# PLAN — humAIn Astro + Keystatic rebuild

Living tracker for the migration of the Pulse (06) static HTML design into
Astro + Keystatic. Claude Code updates this file as work progresses — keep the
checkboxes, decision log, and open questions current. One phase per session.

**Source design:** `humAIn - 06 Pulse.html` (hand-built single page, committed
at `_source/humAIn - 06 Pulse.html`).

---

## Phases

- [x] **Phase 0 — Repo + tracking setup** *(2026-06-10)*
  - Blank repo connected (`rightothen/humain-site`), `CLAUDE.md` + `PLAN.md` created.
  - Deviation from original plan: repo is in Paul's account, not the site
    owner's; hosting starts on Vercel, not Netlify. See Decision Log.
- [x] **Phase 1 — Scaffold Astro** *(2026-06-10)* — Minimal template, Astro
  5.18.2 (later upgraded to 6.x). TypeScript strict, no UI framework. Dev
  server and production build verified.
- [x] **Phase 2 — Port the Pulse design** *(2026-06-10)* — BaseLayout + 14
  section components + global stylesheet; hero waveform PNG extracted to
  `public/images/humain-waveform.png`. Design confirmed good by Paul.
- [x] **Phase 3 — Content collections** *(2026-06-10)* — Six collections
  (speakers, schedule, news, gallery, sponsors, faq) defined in
  `src/content.config.ts` with Zod schemas and one example entry each.
- [x] **Phase 4 — Wire collections into the page** *(2026-06-10)* — Voices,
  Articles and Gallery render from `getCollection()`. Full-list pages
  (`/voices`, `/news`, `/gallery`) and news article pages (`/news/[slug]`)
  built. Featured curation helper, keynote badges, edition/archive fields,
  `TICKET_URL` constant, footer links all wired.
- [x] **Phase 5 — Keystatic admin** *(2026-06-10)* — `keystatic.config.ts`
  mirroring all six Zod collections. Astro 6 upgrade. Build green.
- [x] **Phase 6 — Forms** *(2026-06-12)* — Contact form (`src/components/Contact.astro`)
  built with Web3Forms (host-agnostic). Four enquiry types: Suggest a speaker,
  Join the advisory panel, Become a commercial partner, Subscribe to newsletter.
  Selected option becomes email subject; submissions go to `admin@humain.au`.
  `WEB3FORMS_ACCESS_KEY` env var required (set in Netlify).
- [x] **Phase 7 — SEO + deploy** *(2026-06-14)* — `@astrojs/sitemap` installed,
  `site: 'https://www.humain.au'` set in `astro.config.mjs`. `BaseLayout.astro`
  updated with canonical, OG/Twitter card meta, JSON-LD Event schema. Article
  pages pass per-article description/ogImage/publishDate. `public/robots.txt`
  added. OG default image placeholder at `/images/og-default.jpg` (needs real
  image uploaded to `public/images/`).
- [x] **Phase 8 — Handover hardening** *(2026-06-14)* — `EDITING.md` written
  for the owners: covers Keystatic login, all six collections, deploy cycle,
  image uploads, draft/active flags, ticketing URL, and troubleshooting.
- [x] **Phase 9 — Migration to owner's accounts** *(2026-06-12)* — Repo copied
  (mirror push) to `catmcliminal/humain-2026-`. Adapter swapped from
  `@astrojs/vercel` to `@astrojs/netlify` (v7). Keystatic GitHub App
  (`humainCat-keystatic`) created manually and installed on the new repo.
  Netlify project `humain2026v2` connected to `catmcliminal/humain-2026-`,
  all five env vars set, site deployed and live at
  https://humain2026v2.netlify.app. `.npmrc` added with `legacy-peer-deps=true`
  to resolve adapter peer dep conflict on Netlify's npm.
  **Remaining:** finalise domain, update Keystatic GitHub App callback URL
  to the real domain, remove Paul's Vercel project.

## Design additions (2026-06-12)

- **Audience section** updated with real delegate personas (CMOs & marketing
  leaders, Founders, Researchers, Creative directors) + past-delegate stats
  (56% marketing leaders, 81% senior decision-makers).
- **Tickets section** added (`src/components/Tickets.astro`) — three early-bird
  tiers (Conference $595, Workshop $475, Conference+Workshop $795, all +gst)
  with 25 August deadline callout. All link to Humanitix.
- **Conference section** tiers updated with correct pricing to match.
- **Speaker role tags** — yellow "Speaker" / pink "Advisory panel" tag on all
  voice cards, driven by `advisory` boolean in the speakers schema.
- **Nav logo** links to `/`.
- **`TICKET_URL`** set to `https://events.humanitix.com/humain/tickets`.

## Decision log

| Date | Decision | Why |
|------|----------|-----|
| 2026-06-09 | Stack: Astro + Keystatic (GitHub mode), content in repo, images in repo | Clean non-technical handover; no extra services |
| 2026-06-10 | Start in `rightothen/humain-site` under Paul's account; copy to owner later | Owner hadn't set up accounts yet |
| 2026-06-10 | Deploy to Vercel in the interim; Netlify remains the intended final host | Owner hadn't provided Netlify details |
| 2026-06-10 | Image fields are repo-relative `/images/...` string paths, not Astro `image()` imports | Keystatic stores uploads to `public/images/` and writes back the path |
| 2026-06-10 | Schedule `speaker` is free-text, not a `reference('speakers')` | Keeps schema simple; can upgrade later |
| 2026-06-10 | Homepage curation = "featured first, then fill" (news→3, gallery→7, speakers→4) | Owner wants to pin items; homepage must never look empty |
| 2026-06-10 | Reordering via numeric `order` field, not drag-and-drop | One-file-per-entry collections can't be drag-reordered in Keystatic |
| 2026-06-10 | `TICKET_URL` constant in `src/config.ts` | Owner confirmed ticketing is external; one-line swap when URL known |
| 2026-06-10 | `keynote` flag on speakers, separate from `featured` | Keynotes shown larger + atop /voices, independent of homepage curation |
| 2026-06-10 | `active` + `year` fields on speakers/schedule/sponsors | Lossless yearly content swaps; `CURRENT_EDITION_YEAR` is the roll-over switch |
| 2026-06-10 | Upgrade to Astro 6 (6.4.5) | Security advisories patched only in 6; Keystatic supports 6 |
| 2026-06-10 | Keystatic rich-text uses `fields.markdoc` with `extension: 'md'` | Writes plain `.md` files matching the glob loader |
| 2026-06-12 | Forms use Web3Forms, not Netlify Forms | Host-agnostic; works on both Vercel and Netlify; no backend needed |
| 2026-06-12 | Repo copied (mirror push) rather than transferred | Paul not available; copy is lower risk; original stays as backup |
| 2026-06-12 | `legacy-peer-deps=true` in `.npmrc` | `@astrojs/netlify` v7 peer dep conflict with npm's strict resolver on Netlify CI |
| 2026-06-12 | `advisory` boolean on speakers (separate from `keynote`) | Owner wants advisory panel members visually distinguished from speakers |
| 2026-08-05 | New `advisory` content collection, independent of `speakers` | Owner wants Speakers and Advisory Panel edited as fully separate pages/collections, not one shared record with a flag. `/community/advisory` now reads its own `src/content/advisory/*.yaml` files (own Keystatic collection, own `public/images/advisory/` directory). The `advisory` boolean on `speakers` is kept as-is — it only drives the pink/yellow tag on `/voices` and is unrelated to which page's content an editor manages. The 9 people who are both speaking and advising now have two independent entries (one per collection); editing one does not affect the other. |
| 2026-08-12 | Editorial standards published as its own page at `/about/editorial-standards`, not a section of `/about` | It's a trust document people link to and arrive at directly (sources, PR contacts, partners), and a discoverable editorial policy is an E-E-A-T signal for a publisher. Nesting under `/about` (following the `/community/advisory` precedent) leaves room for a corrections policy or ownership statement later. Hard-coded like `/privacy` and `/terms` rather than a Keystatic collection — a one-entry collection adds handover clutter for a page that changes rarely. |
| 2026-08-12 | Gift register is a Keystatic collection (`gifts`), not a hard-coded page like editorial standards | A register is a living record maintained by whoever receives the gift, so it has to be editable without code — the opposite of the editorial standards page, which is fixed prose. Sorted by `dateReceived` (newest first) with no `order` field, since a register is chronological. Recording threshold is $50, stated on the page. Fields are deliberately minimal (no outcome/status field) — Cat's call. |
| 2026-08-18 | `/programme` rebuilt to the wireframe; each session gets its own page at `/programme/[slug]` | The programme index was one long list with full descriptions inline, which neither scanned nor gave a session anywhere to be linked to. Traffic from a speaker's own post or an ad lands on one session, cold, with no idea what the event costs — so each session now has a page carrying its own title, hook, portraits, JSON-LD and a price for the day it runs on. Descriptions moved off the index onto those pages so the copy isn't duplicated across two URLs. Rows on the index are links, not expanders. |
| 2026-08-18 | Themes tag sessions; they are not a filter or a track structure | Sessions carry a `themes` array and show the theme names as tags on the row and the session page. A client-side filter over the running order was built first and **removed the same day** with the themes card grid — neither was in Cat's wireframe. Tagging is what survived: one source of truth for the schedule, no JS needed, and nothing on the page that Cat did not ask for. |
| 2026-08-18 | Ticket tiers extracted to `src/data/tickets.ts` | Session pages show the entry price for their day, so the prices existed in two places the moment those pages were built. One module, read by both `Tickets.astro` and `/programme/[slug]`, means a price change lands everywhere at once — same reasoning as `TICKET_URL`. |
| 2026-08-18 | **Never invent copy for this site.** Where a layout needs words that were not supplied, render nothing and report the word count | Cat writes the copy. Invented text reads as approved once it is on the page, and on a live site it becomes a claim the business must stand behind. 56 words of invented copy reached production in this rebuild and had to be pulled. Also saved to Claude Code's memory so it survives future sessions. |
| 2026-08-18 | `humain-session-page.html` is a draft, not a source of approved copy | Session hooks taken from that wireframe were pulled from the live site twice. Anything sourced from a wireframe must be flagged as draft and confirmed before it ships, even though the file came from Cat. |
| 2026-08-18 | Session `hook` is set from Cat's supplied text; `description` is never edited to accommodate it | The first attempt lifted each hook's opening sentence out of the description so it would not appear twice. Cat's instruction is that descriptions are untouched, so the hook repeats its description's opening by design — on a session page the hook is the lede and the full description follows. "The discipline of friction" is the one approved exception. |
| 2026-08-18 | `stage` and `format` removed from the schedule collection entirely | There is only one stage, so "Main stage" said nothing. `format` ("Keynote", "Presentation") was added during the rebuild without sign-off. With both unrendered, leaving them in Keystatic would have meant fields that do nothing — handover clutter. |
| 2026-08-06 | Confirmed 2026 Speakers roster: Pip Bingemann, James Caldwell, Tea Uglow, Marie-Céline Merret, Vinne Schifferstein, Bridget Cleary, Kent Boswell, Marcus Tesoriero | Owner confirmed these 8 as the actual speaker lineup. Set `active: false` on the other 6 speaker entries (Annie Liao, Dave King, Karen Powell, Joana Barros, Jeremy Somers, Sarah Yassien) — they were advisory-panel-only, not speaking. Data kept, not deleted; they remain live on `/community/advisory` via their separate `advisory` collection entries. |
| 2026-09-17 | Hero carries a day-by-day split; the existing "Two days…" sentence stays above it | Cat supplied separate Day one / Day two copy plus a date line for each. The sentence already on the page covers both days at once, and her instruction was to put the new block *under* it, so the general line now leads and the two days expand it. The date lines are paired one-to-one with the days as mono meta labels — 13 October over Day one, 14 October over Day two — which is a layout decision, not copy. Day one takes a pink left rule and day two grey, so the conference day reads as primary. |
| 2026-09-17 | Hero and About CTAs point at `/programme`, not `TICKET_URL` | The hero's two buttons are now "Get tickets" and "Explore the programme" ("Read the media" dropped); About's single CTA changed from tickets to the programme on Cat's instruction. Every other section on the homepage still ends in a ticket button, so the page was asking for the sale nine times before it had shown anyone the programme. About also lost its `EarlyBirdNote` — that note only makes sense beside a ticket CTA — and its now-unused `TICKET_URL` / `EarlyBirdNote` imports. |
| 2026-09-17 | The About prose block runs the **full width** of the wrap: left-aligned, no max-width | Three passes in one session. Built centred (auto margin, centred subhead), which left the column floating in a gutter, out of line with the section `h2` and its CTA. Left-aligned next, but a 62ch cap was kept for line length — that put the block at 55% of the row with all the leftover space pooled on the right, which reads as a hole rather than as margin. The cap is now gone and the text flows edge to edge in the wrap; each paragraph is two lines instead of four. Cat's call, made twice and explicitly. Measured line lengths: 76 characters capped, 128 at a 1024px window, 168 at the full 1320px wrap. The 45–75 character convention was cited against this and was presented more firmly than the evidence supports — the research is mixed (longer measures have tested *faster*; comprehension peaks around 55) and line length bites hardest in sustained reading, not in a four-paragraph block on a landing page. **Default for prose blocks added to a section: left-aligned, full width, no cap.** |
| 2026-09-17 | The homepage speaker presence moved above Partners and shrank to four cards; the old "The voices." section is gone | Cat's "Meet the people leading AI adoption" copy needed a home, and she placed it above the partners strip — well up the page from where the speakers used to sit. Rather than run cards in two places, the six-card `05 — Speakers` section was removed from the homepage and `Voices.astro` deleted; the new `Lineup.astro` carries the copy plus four cards (featured first, then by `order`), which fills exactly one row of the shared four-column `.voices` grid with no orphans. `/voices` is untouched and still lists everyone. The `— The lineup` corner label was invented during the build, flagged as invented, and then confirmed by Cat — it is her wording now, not a leftover. |
| 2026-09-21 | Day one carries a timed running order; the breaks and the Creative Megathread heading are rows from `src/data/markers.ts`, not schedule entries | Cat supplied a full day-one running order with times, which is the first time the programme has had a shape rather than a list. Sessions took their `startTime` and a renumbered `order`; the rows between them — morning tea, lunch, the afternoon break, networking drinks, and the "Creative Megathread" heading over its four sessions — are not sessions, so giving them collection entries would hand each one a page at `/programme/[slug]`, a speaker field and a portrait grid it has no use for, and put "Morning tea" in Keystatic's session list beside the talks. They live in a data module and share one `order` scale with the collection, which is the same call already made for `roundtables.ts`, `days.ts` and `upfronts.ts`. The session time also moved above the portraits in the row: with a time on every row it now reads as a gutter down the day, which it could not do sitting under portraits of varying height. |
| 2026-09-18 | `/voices` sorts on the speaker's name, not on `order` | `order` was meant to encode alphabetical-by-first-name and the page's comment said so, but every speaker added since was appended at the end — the page ran A–V and then eight more out of sequence. Sorting on the name itself means a new entry lands correctly with nobody renumbering, which suits a collection a non-technical editor maintains. A leading title is stripped from the sort key, so "Dr Patrick Aouad" files under P while still displaying in full (covers Dr, Prof, Mr, Mrs, Ms, Mx). `order` now does one job only: the sequence of the featured four on the homepage. |
| 2026-09-25 | New "Featured speakers from" logo band added to the Hero, between the pulse waveform and the topic ticker | Cat asked for a company-logo strip in that exact position to signal calibre early, before the fold ends. Kept inside `Hero.astro` (not a new top-level section component) since it sits between two elements — `PulseBand` and the `.ticker` strip — that already live inside the hero `<header>`, the same way the ticker itself does. Chips are white, matching the existing `.partner-tile-logo` convention in `Partners.astro`, since the site is dark-themed and none of the source logo files are designed for a dark background. |
| 2026-09-25 | AiCandy's chip in the featured-speakers band is dark, not white | Its only source file (`AiCandy.png`) is white-only artwork on a transparent background — confirmed by test-rendering it on black — so it would be invisible on the white chip every other logo uses. Given a `dark: true` flag in the `featuredSpeakerCompanies` array in `Hero.astro` and an `.is-dark` chip modifier (`--panel-2` background) rather than sourcing a different-coloured AiCandy file, since none exists in the shared assets folder. |
| 2026-09-25 | ACAM gets its own cropped logo file (`ACAM-mark.png`), separate from the shared `Australian_Centre_for_AI_in_Marketing.png` | The shared square PNG has ~100px of transparent padding above and below the actual mark (256×256 canvas, artwork only 244×53), so at the featured-speakers band's shared chip height it rendered far smaller than the other logos, which are closer to full-bleed. Traced the artwork's bounding box, trimmed to it and re-padded evenly (10px), giving a 264×73 file that fills the chip like its neighbours. The original square file is untouched and still used as-is by `/partners` and the `Audience.astro` "Previous attendees" logo cloud, both of which size it as a fixed square and would distort a wide crop. |
| 2026-09-25 | Emma Barbato's workshop uses The Bruce Ryder Show promotional image as its session portrait, not her headshot | Cat's explicit instruction: "use the Bruce Ryder show image for the workshop, Emma headshot for speaker listing." The `photos` field on a schedule entry is documented as "one photo per speaker on the session" and every other use of it is a headshot, but the field just takes an image path — nothing stops it carrying session artwork instead when that's what's wanted. Her own `speakers` collection entry (which drives `/voices` and the homepage lineup) keeps her actual headshot. |
| 2026-10-22 | Manifesto participation (votes, margin notes, added lines, proposals, signatures) is stored in Netlify Blobs behind `/api/manifesto`, not in a hosted database | The handoff needs a backend, but CLAUDE.md rules out separate services. Blobs is part of the Netlify account the site already runs on, so there is still one repo, one host. One JSON document with etag-guarded writes; visitor identity is an anonymous `hm_vid` cookie. The prototype's seeded votes, notes and signatories were fabricated and are **not** shipped — everything starts at zero. |
| 2026-10-23 | `/manifesto` rebuilt to the v2 design in place — no second route | A v2 handoff (index of the eleven, draggable quote board, full-colour principle panels, live ranking, pill signatory wall) replaced v1 the day after v1 merged. Same URL, same API and storage; only the page, the principle data (quotes added to 3, 5, 6, 7, 10) and two small API changes (own signature flagged for the pink pill; a `hidden: true` flag on any post, set by hand in the blob, hides it from the page). Quote-board positions live in the visitor's localStorage only. |
| 2026-10-23 | `/resources` is an orphan page: no Nav/Footer link, `noindex, nofollow`, and filtered out of the sitemap in `astro.config.mjs` | Cat asked for a direct-link-only page carrying the speaker/partner resources article (Unstereotype Alliance, Gust PR, LEOPRD, Screen Swap offer, Obsessd, SI Global, RGA). Copy is verbatim from her Word doc; the doc's internal notes ("alternate images" links, "use slides or do you have an image Cat?") were left off the page. Content is hard-coded in `src/pages/resources.astro` with images in `public/images/resources/`, not a Keystatic collection. |
| 2026-12-11 | Firehose rebuilt as `/firehose` on this site, with its data in Netlify Blobs (`firehose` store) behind `/api/firehose`; the old Supabase database is retired and none of its data is migrated | Cat asked for the feed on humAIn with the schema, plan, weighting and sources carried over, not the old links and submissions. Blobs follows the manifesto pattern: only the site's server reads or writes it |
| 2026-12-11 | Firehose refreshes once a day (`0 19 * * *` UTC, 6am AEDT) from `netlify/functions/firehose-refresh.mts`; that `schedule` line is the one setting, with `REFRESH_LABEL` in `src/data/firehose.ts` for the page text | Cat said a daily update is enough. The public feed is cached on Netlify's CDN for an hour, so visits almost never run server code |
| 2026-12-11 | Firehose security: server fetches feeds itself (no CORS proxies or rss2json), feed text stripped of markup and rendered as text only, curator sign-in is a password in `FIREHOSE_CURATOR_PASSWORD` with a signed cookie and 10 failed tries an hour, submissions checked server-side with per-visitor limits and a honeypot | Fixes for the issues found in the old app, which used `?curator=true` in the URL, a browser-side AI key and an open database |
| 2026-12-11 | Firehose "Why this matters" notes are AI drafts held for Cat to publish by default (`FIREHOSE_SUMMARY_REVIEW`), labelled AI-drafted, written automatically for the top 10 stories each refresh plus every Gem and approved submission (`FIREHOSE_SUMMARY_TOP_STORIES`, 0 = Gems and submissions only), with a daily cap | The editorial standards say published writing is human authored; review mode keeps that true until Cat decides otherwise. One note per story keeps the cost to a few dollars a month |
| 2026-12-11 | Firehose page copy (headline, intro, How it works) is draft text adapted from the old app's About box and must be replaced with Cat's words before it goes live | "Never invent copy for this site" above |
| 2026-12-14 | Firehose has reader up/down votes (👍 👎 with counts), one per browser per story, in a `votes` blob behind `/api/firehose/votes`. Votes never change score or order; ▲▼ weighting stays curator-only | Cat asked for reader voting. Counts-only because anonymous votes are easy to game; letting them affect ranking is a later choice |
| 2026-12-15 | Firehose headline, intro and How it works are now Cat's wording (replacing the 2026-12-11 draft copy); headline accent is brand pink. The source list in How it works is typed by hand, so update it if sources in `src/data/firehose.ts` change | Supplied by Cat |
| 2026-12-15 | A queued Firehose submission emails Cat through Web3Forms, sent from the submitter's browser with the contact form's key | No new service or setting. Web3Forms' free plan doesn't take server requests. The alert shares the contact forms' monthly allowance |
| 2026-12-16 | Firehose notes are written as "we"/"us" (humAIn), never "I"/"my"; quotes keep the source's exact words, swearing included; notes never mention "the excerpt". The checker flags "I" (outside quotes) and "excerpt" | Plain direct wording over idiom, and closing with what to ask or check. Cut clauses that only spell out the implication; ask what is human authored when AI makes creative work; close with a direct question or what to ask. Short sentences, one idea each, and no "get to" (use the direct verb). Learned from four of Cat's edits to AI drafts ("stuck with me" to "stuck with us", "nobody cares" to the quoted words, the METR/excerpt sentence cut). Notes already published still say "I" until edited |
| 2026-12-16 | Fixed the note tidy-up stripping the opening quotation mark from any note that began with a quoted phrase; it now only removes quotes wrapping the whole note | Cat reported missing opening quotes were frequent; the old code removed a leading quote from every draft |
| 2026-12-16 | Firehose has two new topics, Personal Agents and Agentic Commerce, matched by keywords in `src/data/firehose.ts`. Stories get a topic when the feed refreshes, so existing stories pick them up on the next refresh | Cat asked for them; keywords chosen by Claude and open to change |
| 2026-12-16 | A Gem is clearer on the page: the card gets a blue tint, a solid blue edge and border, and the Gem button turns solid blue with a halo when on | Cat asked for a colour change when Gem is switched on |
| 2026-12-16 | Gem and Approve answer immediately; the story's "Why this matters" note is asked for in a second request afterwards, with a "Writing a note…" message | Clicking Gem seemed to do nothing once the Anthropic key was set, because the first request waited up to 8 seconds for the note before answering (likely cause, not confirmed in logs) |

## Day one running order (2026-09-21)

Times and sequence set from Cat's supplied running order. Two items in it had
no entry yet and were created with only what she supplied — title, time,
speaker where given, and nothing else:

- `acknowledgement-and-opening-address.yaml` — 09:00, Cat McGinn, curator.
- `fork-this-industry.yaml` — 16:25.

Both render as bare rows and have thin session pages until copy is supplied.
No hook or description was written for either (see the "never invent copy"
decision of 2026-08-18).

**Creative Megathread (2026-09-21):** the four sessions and their sequence are
confirmed. Two changes came out of that confirmation:

- The debate's moderator moved out of the free-text `speaker` line into the
  `moderator` / `moderatorPhoto` fields, pointing at `/images/team/cat-mcginn.jpg`,
  so Cat gets a labelled portrait like Aleisha McCall does on The Human Dividend.
- `The Return of Big Ideas.` became `The Return of Big Ideas: Making the
  Impossible with AI` — one title rather than a title plus a hook carrying the
  subtitle. Its `hook` was deleted rather than rewritten: it held those same
  words, so keeping it would print the subtitle twice in a row. **That session
  page now has no lede line** until Cat supplies one. The file name, and so the
  URL `/programme/return-of-big-ideas`, is unchanged.
- No "Debate:" prefix on `When Anyone Can Make Anything…` — Cat's call.

**Revised 2026-10-07:** Cat supplied a new day-one running order. Changes:

- The Acknowledgement and Stela Solar's opening are now one 09:00 row,
  *Acknowledgement and Opening Address*, speaker Stela Solar. The separate
  `opening-remarks-australian-ai.yaml` was deleted.
- *What remains human / human remains* (Cat McGinn) at 09:10 replaces Closing
  Remarks: `closing-remarks.yaml` was renamed to `what-remains-human.yaml` and
  retimed. The day no longer has a closing-remarks row; networking drinks now
  start at 17:10.
- Later sessions moved by 5–10 minutes (Human Dividend 11:40, Machine in the
  Middle 12:05, lunch 12:35, Upfronts 13:35, Who Does AI Think We Are? 14:25,
  Bridging the Missing Rung 15:25, Discipline of Friction 15:55, Fork This
  Industry 16:20). The afternoon break (15:10) now comes *before* Bridging the
  Missing Rung, so the two swapped `order` values; day-one `order` values were
  renumbered to match.
- Fork This Industry now has speakers (Tea Uglow, Bridget Cleary) and a
  description: Bridget's case ("Bridget will argue that…") followed by Tea's
  ("Counter position: …"), both supplied by Cat. The "no copy yet" note above
  no longer applies to it.

**Not on the page:** the 14:15 slot Cat has reserved for a topical session. It
is a hold in the internal running order, not something to publish, so it leaves
a gap between the AI Upfronts (13:25) and Bridging the Missing Rung (14:40).

**Open:** the four Creative Megathread sessions have no individual start times —
only the 09:40–10:40 block does. End times were not supplied for anything and
none were inferred.

## Programme rebuild (2026-08-18)

Rebuilt `/programme` from Cat's wireframe and added a page per session.

- **`src/data/themes.ts`** (new) — the four themes as data (`id`, `num`, `name`,
  `hook`). Tags sessions; the theme names show as tags on the row and the
  session page. A `short` abbreviation field existed for the filter's dense rows
  and was removed with the filter. The long-form
  theme copy in `Themes.astro` is deliberately **not** generated from this file
  (that wording is approved and hand-edited), but the four `name` values and its
  `<h3>`s must be renamed together.
- **`src/data/tickets.ts`** (new) — the three tiers, extracted out of
  `Tickets.astro`, which now renders from it. Session pages call `ticketForDay()`
  to show the cheapest tier admitting that day, so prices can't drift between the
  pricing table and a session page. Also carries the per-tier `label`,
  `dateLabel`, `features`, `cta` and `eyebrow` used by the programme ticket
  section.
- **`src/components/TicketsProgramme.astro`** (new) — the ticket section at the
  foot of `/programme`, built to Cat's wireframe: three cards showing what each
  tier includes, "Most booked" on the both-days card, and the group-rate and
  association-code notes. Same data and prices as the homepage `Tickets.astro`,
  different layout, because someone reading the programme is choosing between
  the days rather than just learning tickets exist. The generic "Get tickets"
  button that used to close the page was dropped — each card now has its own CTA.
  **Note the two different savings:** the card reads "Saves $275", which is
  against buying both single days at early bird ($595 + $475 − $795), while the
  tier's `saving` field is $200, against its own standard price ($995). Both are
  true and answer different questions, so they are kept separate; the $275 is
  derived by `bothDaysBundleSaving()` rather than hard-coded.
- **`schedule` schema gained `hook` and `themes`** — mirrored in
  `keystatic.config.ts` (`themes` is a multiselect). A `format` field was added
  at the same time and **later removed entirely**, along with the pre-existing
  `stage`, on Cat's instruction (see the 2026-08-18 note below).
- **`/programme`** — day-grouped session rows under the original
  "Sessions announced:" heading. Each row is a link to the session page and
  carries a `FULL SESSION →` button; the button is a `<span>`, not a nested
  anchor, so there is one link per row.
  An at-a-glance stats panel, a themes card grid, a theme filter and a
  "The running order." heading were built and then **all removed at Cat's
  direction (2026-08-18)** — none were in her wireframe. They existed only
  because the programme wireframe artifact could never be fetched (403 on every
  attempt), so the page was inferred from the session-page wireframe instead.
  **That inference is the root cause of every copy problem in this rebuild.**
- **`/programme/[slug]`** (new) — a page per session: day and theme tags, hook
  as lede, speaker portraits, description, ticket aside priced off the session's
  day, and up to three related sessions sharing a theme. Carries BreadcrumbList
  + Event JSON-LD with `superEvent` pointing at humAIn 2026 and the real venue
  from `src/data/venue.ts`. Session descriptions live here only, not on the index.
  The theme labels — breadcrumb and the chips under "Explore the themes this
  sits in" — are **plain labels, not links** (Cat, 2026-08-18). The only links on
  a session page are the programme, the ticket CTAs and the related sessions.

**The wireframe's six extra sessions were deliberately not added** (Cat's call,
2026-08-18): AI Upfronts, Round tables at lunch, Fork This Industry, When the
budget ceiling disappears (AiCandy), Screen Swap, Build Club. The page ships
with the five confirmed sessions only. The copy for the six was transcribed
from the wireframe and briefly committed, so it remains recoverable in this
branch's history at `f669283` if any of them are confirmed later. This also
means **Ashlea Vallance no longer needs a `speakers` entry** — Screen Swap was
the only thing referencing her.

Consequence at the time: **"Culture as Training Data" had no sessions left**, so
it dropped off the theme cards and filter chips on `/programme`. Both of those
are since gone, so this no longer has any effect — themes now only ever appear
as tags on the sessions carrying them, and a theme with no sessions simply is
not shown anywhere on `/programme`. The homepage `Themes.astro` section still
shows all four, which is correct: it describes the programme's subject matter,
not what has been scheduled.

**Both open questions closed by Cat (2026-08-18):**

1. **Venue** — Stone & Chalk Sydney, 477 Pitt St, is correct. No prose needed
   changing: the site already stated it correctly everywhere (the FAQ entries,
   `/faq`, the meta descriptions and the conference JSON-LD). An earlier note in
   this file recording "venue TBA" as a *fixed* stale fact was misread as the
   venue still being unknown — it was not.
   The real gap was in the new per-session `Event` JSON-LD, which carried a
   generic `Sydney, Australia` Place. The venue is now `src/data/venue.ts`, used
   by both `BaseLayout.astro` and `/programme/[slug]`, so the two can't drift.
   Prose mentions are deliberately not generated from it — search for
   "Stone & Chalk" if the venue ever moves.
2. **Theme 02 naming** — "Brand Discovery in the AI Age" is correct, which is
   what the code already used. No change.

**Unrelated problem found:** `.npmrc` is **missing from the repo** — untracked,
not in `.gitignore`, and absent from git history. CLAUDE.md documents it as
required at repo root (`legacy-peer-deps=true`) for Netlify's npm install to
resolve the `@astrojs/netlify` peer-dep conflict. Local `npm install` currently
succeeds without it, so this may no longer bite, but the documented setup and
the actual repo disagree. `node_modules` was also corrupted (truncated `shiki`
and `@rollup/rollup-darwin-arm64` binaries) and had to be reinstalled from the
lockfile before the build would run; `package-lock.json` was left untouched.

## Open questions

1. **OG share image** — upload a real one to `public/images/og-default.jpg` (1200×630px). Currently a placeholder, so link previews on LinkedIn/Slack/X are weak.
2. **Real gallery photos** — 2025 photos and 13 Day one 2026 photos are in (see 2026-10-16 note). None of the 2026 photos have captions yet.
3. **Paul's Vercel project** — still running at humain-site-seven.vercel.app. Decommission once the Netlify site is confirmed stable on the real domain.
4. **The five-section prose block on `/programme`** ("Turning AI adoption into real marketing advantage" and the four headings after it) predates the rebuild but its author is unconfirmed. Every other block on the page has been traced to Cat; this one has not. Confirm or replace.
5. **"Explore the themes this sits in"** on session pages is now a non-interactive restatement of the theme tags already in the hero, since the chips no longer link. Keep as labels, point somewhere, or remove.
6. **Two live ticket claims need to be true at the Humanitix end** — group rates from three tickets, and ACA/IAB/ACAM association codes at checkout. Both came from Cat's ticket wireframe and are on the live page.
7. **Day headers have no descriptor.** The invented ones were removed; if a line is wanted under `Day 01 / 13 October 2026` it is 6 words per day.
8. **Lucinda Barlow's headshot is landscape** (1000x667, from a file named "low-res") and crops hard in the portrait slots. A portrait original would fix it. Her bio is ~250 words, the longest on `/voices`, and speaker bios render as a single paragraph there.
9. **"two billion daily users"** in Lucinda's bio is YouTube's monthly figure, not daily. It is a public claim about a third party on a live page.
10. **`.npmrc` is missing from the repo** — untracked, not gitignored, absent from git history, though CLAUDE.md documents it as required for Netlify (`legacy-peer-deps=true`). Builds currently succeed without it, so either the docs are stale or the file needs restoring.
11. **"One room" appears twice in the About section** — the section `h2` is "Two conversations, one room." and the new subhead is "One room. A shared frame of reference." Both are Cat's words and both are live; flagged on PR #50 and not changed. Confirm or reword one.
12. **The `keynote` flag does nothing.** Four speakers carry `keynote: true`, but neither `/voices` nor the homepage lineup reads it — no larger card, no pull to the top. `SpeakerCard` still accepts a `keynote` prop and `.voices-keynotes` styling still exists, so the capability is there and simply unused. Either wire it back up (it would need deciding how keynotes sit against the new alphabetical order), or drop the field and its Keystatic entry as handover clutter. EDITING.md currently describes the behaviour as if it works.
13. **The homepage cards render Lucinda, Robin, Tea, Kate** — Cat listed Kate third. Within the featured group cards keep their `order` value (Tea 33, Kate 35), so matching her sequence means editing `order`, which also moves them on `/voices`. Left as-is pending her call.
14. **Homepage section numbering has a gap** — removing `05 — Speakers` leaves the page reading 01, 02, 03, 04, 06, 07, 08. The new lineup section is deliberately unnumbered (like `— Partners` and `— Contact`). Renumber Gallery/Praise/Community down one, or leave it.
15. **"Their learnings, Their definitions of value."** on the homepage lineup section has a capital T mid-sentence after a comma. Rendered exactly as Cat supplied it and queried twice without an answer; still live as written.
16. **AI Upfronts' hook still says "a panel of VCs gives live feedback"**, but none of the three panellists added so far are VCs: Stela Solar (CEO, Stone & Chalk — an innovation community), Annie Liao (Founder & CEO, Build Club / Solaris) and Sam Garven (early-stage advisor/consultant) are operators and advisors, not investors. Confirm the panel's actual composition and reword the hook/description if "VCs" is no longer accurate, or leave as-is if more confirmed panellists will be VCs.

## Session notes

- **2026-06-10** — Phases 0–5 completed. See original session notes for detail.
- **2026-06-12** — Design updates (Audience, Tickets, Contact form, speaker tags,
  nav logo, ticket URL). Phase 9 migration: repo copied to `catmcliminal/humain-2026-`,
  Netlify adapter swapped, Keystatic GitHub App created manually (auto-onboarding
  failed due to OAuth callback timing issues), site live on Netlify.
  Branch for this session: `claude/gracious-feynman-c1oyzc` (Paul's repo).
  Next session should use `catmcliminal/humain-2026-` directly.
- **2026-06-14** — Domain confirmed `www.humain.au`. Phases 7 and 8 complete.
  SEO: sitemap, canonical, OG/Twitter meta, JSON-LD Event schema, robots.txt.
  EDITING.md written. FAQ content added (6 real entries). Real speakers and
  gallery images still pending — add via Keystatic once domain is connected.
- **2026-08-10** — Search & AI-visibility workstream. Shipped on main: rebuilt
  Event JSON-LD (three named Humanitix offers, date-aware early-bird flip after
  25 Aug, timezone-correct dates, audience/capacity/venue), new `/faq` page
  rendering the faq collection with FAQPage JSON-LD (nav + footer links),
  cluster-targeted page titles, default meta updated, stale FAQ facts fixed
  (venue TBA, conference-pass day scope), banned-word cleanup in bios.
  PR #1 (five answer-engine FAQ entries + plain-facts intro on /faq) —
  **merged and live 2026-08-12**, see the session note below. New `marketing/`
  folder: outreach-log.md
  (directory/press targets with status), listing-copy.md, pitches.md (for Cat
  to send), monitoring.md (ranking baseline + weekly check). Weekly cloud
  routine created to append to monitoring.md's log (Mon 9am Sydney).
  Directory submissions need Cat (account/form sign-ups). Pricing note: goal
  brief said standard pricing from 8 Aug, but Humanitix still sells early bird
  to 25 Aug — site matches Humanitix; reconcile if unintended.
- **2026-08-10 (speakers)** — Roster additions since the 2026-08-06 confirmed
  eight: Matt Jones (MC), Tara Iwamoto, Julia Vargiu, and Dr Patrick Aouad
  (Founder & CEO, CU Health). Active 2026 speaker count is now 12. Alphabetical
  -by-first-name `order` maintained on each insert — adding a speaker mid-list
  means renumbering everyone after them. **Check:** Patrick's headshot was taken
  from `Dr Pat headshot.png` in the shared assets folder on the assumption that
  "Dr Pat" is him — Cat to confirm, and swap
  `public/images/speakers/patrick-aouad/photo.png` if not.
- **2026-08-11** — Arum Nixon (Chapter Lead, Ad Net Zero Australia) added to the
  speakers collection at `order: 1`, renumbering Bridget through Vinne. Active
  2026 speaker count is now 13. Arum renders first on `/voices` because Annie
  Liao holds `order: 0` but is `active: false` (advisory-panel-only) — if Annie
  is ever confirmed as speaking, flip her `active`, don't reorder Arum.
  Founder photos added to `/about`: the `founders` array in
  `src/pages/about.astro` now takes an optional `photo`, with the `ImageSlot`
  empty state as the fallback, and both Cat McGinn and Belinda Cusack have
  images in `public/images/team/`. Belinda's source is only 346×443, so it is
  slightly soft on retina in the 249px slot — replace with a larger original
  when one exists.
- **2026-08-12** — Editorial standards page added at
  `/about/editorial-standards` (`src/pages/about/editorial-standards.astro`).
  Copy supplied by Cat and rendered verbatim — the wording is not to be edited;
  the page only adds structure (statement lines in the display font, the six
  editorial-test questions as pink-ruled blocks, section rules, sign-off).
  Verified token-for-token against the supplied source, including the
  unclosed parenthesis in "Is it generous?" and the mixed straight/curly
  apostrophes — fix those only if Cat asks. Supporting changes: About is now a
  nav group (About / Editorial Standards) in `Nav.astro`, the page is linked in
  the footer's Company column, `/about` ends with a cross-link, and the
  Organization JSON-LD in `BaseLayout.astro` now carries
  `publishingPrinciples` pointing at the new URL.
- **2026-08-14 (domain live)** — `www.humain.au` is connected and serving.
  Apex `humain.au` A → 75.2.60.5 (Netlify), `www` CNAME →
  `humain2026v2.netlify.app`; nameservers at GoDaddy (`domaincontrol.com`).
  Apex 301s to `www`, http 301s to https, SSL valid. No code change was
  needed — `site` in `astro.config.mjs` and `SITE` in `src/config.ts` were set
  to the final domain back in June, so canonicals, robots.txt and the sitemap
  were already correct. The Keystatic GitHub App's redirect URI is updated and
  verified: `/api/keystatic/github/login` hands off to GitHub with
  `redirect_uri=https://www.humain.au/api/keystatic/github/oauth/callback`,
  and `/keystatic` returns 200. Confirmed it is a **GitHub App**, not an OAuth
  App. The netlify.app URL still serves the same build.
- **2026-08-14 (speakers)** — Neil Ackland (Founder, Lokol) added at
  `order: 13`, renumbering Patrick through Vinne (14–19). Active 2026 speaker
  count is now 14. Bio supplied by Cat, used verbatim. Headshot from the shared
  assets folder (`Neil Profile Headshot 2026.png`) — a 1684×1353 PNG at 2.2MB,
  the largest image on the site — since compressed with the rest (below).
- **2026-08-14 (speaker photo compression)** — All 20 speaker photos resized to
  a 1000px long edge and re-encoded as progressive JPEG q82:
  **14.6MB → 1.6MB (89% smaller)**. Cards render at 273px (546px at 2× DPR), so
  1000px keeps headroom for the single-column keynote layout on mobile. Four
  PNGs and one `.jpeg` became `.jpg`, so their `photo:` paths were updated in
  `src/content/speakers/*.yaml` **and** in
  `src/content/schedule/james-caldwell-keynote.yaml`, which carries its own
  `photos` array — check that file whenever a speaker image is renamed.
  The three RGBA PNGs were flattened onto the card background (`#1c1714`);
  none had real transparency (Patrick's alpha was near-opaque editor noise).
  Originals remain in git history and in the shared assets folder.
  Same pass then run on `public/images/advisory/` (6.1MB → 844KB) and
  `public/images/team/` (0.9MB → 176KB). Path updates followed in the advisory
  YAML (dave-king `.png`, joana-barros `.jpeg`) and in `src/pages/about.astro`
  (cat-mcginn `.png` → `.jpg`). Nofil's advisory photo carried EXIF
  orientation 8; the rotation is now baked into the pixels, so it no longer
  depends on the browser honouring EXIF. Belinda's team photo was left
  untouched — at 346×443 it is already the softest image on the site and
  re-encoding would cost more than the 18KB saved; replace with a larger
  original when one exists. **Site image weight overall: 21.6MB → 2.6MB.**
- **2026-08-18 (Lucinda Barlow + Ben Cooper)** — New opening session added to
  `/programme` at `order: 0`, "The discipline of friction: Why the best brands
  refuse the first answer", an in-conversation session between Lucinda Barlow
  (Head of International Marketing, Uber) and Ben Cooper (Founder, Brainstrust).
  Both added to the `speakers` collection; headshots from the shared assets
  folder, resized to a 1000px long edge and re-encoded JPEG q82 like the rest.
  Alphabetical-by-first-name `order` maintained, so inserting Ben at 2 and
  Lucinda at 11 renumbered everyone after them (old 2–9 shifted +1, old 10–19
  shifted +2). Active 2026 speaker count is now 16.
  **Homepage lineup set to Bridget Cleary, James Caldwell, Lucinda Barlow and
  Tea Uglow** (Cat's call) — those four carry `featured: true`; Ben is on
  `/voices` only. The homepage renders featured speakers in `order`, i.e.
  alphabetically by first name, not in the sequence they were named.
  **Worth checking:** Lucinda's headshot is landscape (1000x667 after resize,
  from a file named "low-res"), so it crops hard in the portrait slot on the
  session page and the square card — a portrait original would sit better. Her
  bio is ~250 words, the longest on `/voices`, and speaker bios render as a
  single paragraph there (only advisory bios split on blank lines), so it reads
  as one block. "entreprenuership" in Ben's supplied bio was corrected to
  "entrepreneurship", and "honors" set to "honours" for house style; the rest of
  both bios is verbatim. The session's themes (Taste Gap, AI & Creative Work)
  were assigned here, not supplied. The claim that YouTube grew to "two billion
  daily users" is from the supplied bio and is worth confirming — YouTube's
  published figure is monthly, not daily.
- **2026-08-18 (Ashlea Vallance)** — Added to the `speakers` collection at
  `order: 2` (renumbering everyone from Ben Cooper onward by +1; active 2026
  speaker count is now 17) and **deliberately not featured**, so she appears on
  `/voices` but not the homepage lineup, which stays Bridget, James, Lucinda and
  Tea. Her Day two workshop "OI: original intelligence." is the last session on
  14 October. This closes the earlier open question about Ashlea missing from
  `speakers` — the wireframe's "Screen Swap" session was dropped with the other
  five unconfirmed ones, and this is a different, supplied session in its place.
  **The workshop copy is deliberately lower-case** ("your team lives on screens.
  slack. zoom. figma. notion.") — that is Cat's styling, not a mistake, and
  should not be sentence-cased. The title keeps its trailing full stop for the
  same reason. Its theme (AI & Creative Work) was assigned here, not supplied.
- **2026-08-18 (invented copy removed)** — Cat's standing instruction: **never
  invent copy for this site.** Fifty-six words of copy on `/programme` and the
  session pages had been written rather than supplied, and went live with PR #3.
  All of it is now removed: the two day-header subtitles, "Day one"/"Day two"
  and the weekday prefixes (restored to the repo's `Day 01` / `13 October 2026`),
  the theme filter and every label in it ("All sessions", "Showing N of N",
  "No sessions in this theme on this day."), the "Details →" row affordance, the
  missing-description fallback sentence on session pages, and the abbreviated
  theme labels in `src/data/themes.ts`. The original section heading
  "Sessions announced:" is restored. Session-row theme tags now use Cat's full
  theme names. The related-sessions heading uses the wireframe's exact wording,
  "More in this theme".
  Removing the filter also removed `themesInUse`, the filter script and its CSS.
  **Every string now on `/programme` traces to a source:** the repo before the
  rebuild, Cat's wireframes, or content she supplied. Where a layout needs a
  string that was never supplied, nothing is rendered — the gap is left and
  flagged rather than filled.
- **2026-08-18 (stage + format labels removed)** — Cat: there is only one stage,
  so "Main stage" is meaningless, and the "Keynote" / "Presentation" /
  "Workshop, 90 minutes" format labels are not wanted. Both fields are gone from
  the schedule collection entirely — Zod, Keystatic and every YAML entry — and
  from the session rows, the session pages and the related-session cards.
  `format` was added during the programme rebuild and never had Cat's sign-off;
  `stage` predated it but rendered nowhere once "Main stage" went, so leaving it
  in Keystatic would have been a field that did nothing. The day cards in the
  lower block also lost their descriptor line: it referenced the removed `sub`
  field (so was rendering empty) and its original wording was
  "Main stage + round tables". Session rows now carry title, hook, speaker and
  theme tags only. Schema comments that described the removed theme filter were
  corrected at the same time.
- **2026-08-18 (all wireframe hooks removed)** — Cat: the sub-copy under the
  session titles was still fake. All five `hook` lines that came from
  `humain-session-page.html` are removed (82 words): Jack of All Prompts (21),
  Scale Speed and Soul (18), The Illusion of AI (15), Build a Business AI Can't
  Commoditise (15), Marketing's Fifth P (13). **The session-page wireframe is
  not a source of approved copy** — it has now twice produced text that had to
  be pulled from the live site. Treat anything from it as draft.
  The only hooks left are the two from copy Cat supplied directly in
  conversation: "The discipline of friction" and "OI: original intelligence.".
  Session rows for the other five now show title, speaker and theme tags only.
  **Resolved the same day:** the `description` bodies on the five original
  sessions were flagged as unverified — they predated the rebuild (checked at
  `bf3bca4`) but their author was unknown. They are Cat's. Every hook she then
  supplied is *verbatim* the opening sentence of its own description, so she was
  reading them off those bodies. The flag is dropped. The five-section prose
  block lower on `/programme` has the same pre-rebuild provenance but no such
  overlap, so its authorship is still unconfirmed — see Open questions.
- **2026-08-18 (session hooks supplied by Cat)** — The five hooks removed
  earlier are replaced with Cat's own wording, pasted per session: Jack of All
  Prompts, The Illusion of AI, Scale Speed and Soul, Marketing's Fifth P, and
  Build a Business AI Can't Commoditise. All seven sessions now have a hook.
  **Set the hook only — never edit the description to match.** The first attempt
  also lifted each hook's opening out of the `description` to avoid it appearing
  twice; Cat's instruction is that the descriptions are not to be touched. The
  supplied hooks therefore repeat the opening of their descriptions, which is
  intended: on a session page the hook is the lede and the description follows
  in full. The one exception is "The discipline of friction", where Cat approved
  the split, so its description starts after the hook.
- **2026-08-18 (FULL SESSION button + theme labels unlinked)** — Each programme
  row gained an explicit `FULL SESSION →` button, Cat's wording. It is a
  `<span>`, not an anchor: the row itself is already the link, and an `<a>`
  inside an `<a>` is invalid markup that would also make a screen reader
  announce each session twice. On session pages the breadcrumb theme and the
  chips under "Explore the themes this sits in" no longer link to the homepage
  `#themes` block, and the link-style hover went with them.
- **2026-08-12 (answer-engine FAQ merged)** — `content/answer-engine-faq`
  merged to main and deployed. The five entries (orders 4–8: AI marketing
  conference Australia, SXSW Sydney gap, best AI marketing event Sydney 2026,
  how humAIn differs, fourth-edition provenance) and the plain-facts intro on
  `/faq` shipped **verbatim** — Cat reviewed and approved the copy as drafted,
  so the deliberately flat, answer-engine register is intentional and should
  not be "fixed" to match site voice. `/faq` now renders 12 questions, all 12
  in the FAQPage JSON-LD. The branch also carried an older
  `src/content/speakers/matt-jones.yaml` (order 15) which conflicted with
  main's (order 12); main's was kept, since 12 is his correct alphabetical
  slot between Marie-Céline and Patrick.
  Speaker roster audited at the same time: orders 0–18, no gaps or duplicates,
  alphabetical by first name with honorifics ignored (Dr Patrick Aouad files
  under P, not D).
- **2026-09-25 (speakers + AI Upfronts panel)** — Three speakers added, each
  with bio verbatim from Cat and a headshot centre-cropped to a square from
  the shared assets folder: **Stela Solar** (CEO, Stone & Chalk; `order: 45`),
  **Emma Barbato** (Creative Director, Hyperfiction Magazine; `order: 46`),
  and **Sam Garven** (Founder, Hello Canopy; `order: 47`; a typo in the
  supplied bio, "building ins the", was corrected to "building in the").
  `ai-upfronts.yaml` gained a `speakers` array for the first time — Stela
  Solar, **Annie Liao** (Founder & CEO, Build Club / Solaris) and Sam Garven
  now list on the panel on `/programme`. See the 2026-09-25 decision-log entry
  on the panel's "VCs" hook and Open question 16.
  A new day-two workshop, **"Build Your First Interactive World"**
  (`build-your-first-interactive-world.yaml`, `order: 20`), was added for
  Emma Barbato — hook and description are Cat's supplied text verbatim, split
  at the first sentence per the existing hook/description convention. Its
  session portrait is The Bruce Ryder Show artwork, not Emma's headshot — see
  the decision log. Separately, **"Build an Agent You Can Trust: Time Under
  Tension"** (`order: 7`), an already-finished workshop that had been sitting
  untracked in the repo from an earlier session, was committed as-is.
  **Kate Westgate's photo was checked, not changed**: Cat asked for the
  colour headshot to replace what was live, but
  `public/images/speakers/kate-westgate/photo.jpg` was already byte-identical
  to the colour file in the assets folder (confirmed by md5) and nothing in
  the codebase references the black-and-white version she also has on hand —
  likely a stale cache on her end rather than a real gap.
- **2026-09-25 (featured speakers logo band)** — New section in `Hero.astro`
  between the pulse waveform and the topic ticker: white logo chips reading
  "Featured speakers from", built out over three requests in the same
  session. Final set of twelve: Unilever, Amazon, Uber, Mutinex, Zambrero,
  RGA, WPP, UN Women, AiCandy, Datacom, ACAM, Telstra. Logo files sourced from
  Cat's shared assets `logos/` folder except Mutinex and RGA, which already
  existed in `public/images/logos/`. See the three 2026-09-25 decision-log
  entries for why the band lives inside `Hero.astro` rather than its own
  component, why AiCandy's chip is dark, and why ACAM has its own cropped
  file (`ACAM-mark.png`).
- **2026-08-12 (advisory)** — Nofil Khan (Founder, Avicenna) added to the
  advisory collection at `order: 7`, renumbering Pip through Tea (8–11). The
  panel is ordered alphabetically by first name, so inserting mid-list means
  renumbering everyone after. Advisory panel count is now 12.
- **2026-08-12 (gift register)** — `/about/gift-register` added, backed by a new
  `gifts` content collection (Zod in `src/content.config.ts`, mirrored in
  `keystatic.config.ts`, documented in `EDITING.md`). Page copy is Cat's,
  verbatim. Cat maintains entries through the Keystatic admin. Linked from the
  "Staff gifts are recorded in a gift register" line on the editorial standards
  page (the words are untouched — only the link is new) and from the footer's
  legal row. First entry recorded: AiCandy branded Frank Green drink bottle,
  24 July 2026, Cat McGinn, from Kent Boswell (AiCandy), RRP $59.99.
  Threshold confirmed by Cat: **anything over $50 is recorded**, stated on the
  page and repeated in `EDITING.md`. Also on Cat's instruction: no `outcome`
  field (declines/returns go in Notes if needed), and no note flagging that a
  giver is also a speaker.
- **2026-08-17 (ad tracking pixels)** — Meta Pixel and LinkedIn Insight Tag
  installed via a new `src/components/TrackingPixels.astro`, rendered once at
  the top of `<body>` by `BaseLayout.astro` (so every page is covered). Both IDs
  come from env vars — `PUBLIC_META_PIXEL_ID` and `PUBLIC_LINKEDIN_PARTNER_ID`,
  documented in `.env.example` — rather than being hardcoded like the GA
  measurement ID, because the ad accounts didn't exist when the code was
  written. **Neither pixel renders until those vars are set in Netlify**: an
  unset ID emits no script, no `<noscript>` image and no requests, verified in
  the build output. Snippets are Meta's and LinkedIn's official ones, unchanged
  except that LinkedIn's bare `_linkedin_partner_id` global is written as
  `window._linkedin_partner_id`, because Astro's `define:vars` wraps inline
  scripts in an IIFE and a bare assignment would have been function-scoped.
  **`netlify.toml`'s CSP had to be widened** — `script-src` now allows
  `https://connect.facebook.net` and `https://snap.licdn.com`, and `connect-src`
  allows `https://www.facebook.com` and `https://px.ads.linkedin.com`. Without
  this the pixels are blocked in production while still working locally, and
  they fail *silently* — the only symptom is no data in Events Manager. Any
  future third-party script needs the same treatment. (Note: `astro dev` serves
  the netlify.toml headers, so CSP problems are reproducible locally — restart
  the dev server after editing them.)
- **2026-08-17 (ticket-click conversions)** — Both pixels report a ticket-click
  conversion, not just page views. Implemented as **one delegated click listener**
  in `TrackingPixels.astro` that matches any `<a>` resolving to `TICKET_URL`,
  rather than tagging the 16–18 individual "Get tickets" CTAs — new ticket CTAs
  are therefore tracked automatically with no extra code, and there is nothing
  to keep in sync. Meta fires the standard **`InitiateCheckout`** event (not
  `Purchase`: the sale completes on Humanitix, which we don't control, so the
  click-through is the deepest step measurable from this site — true purchase
  tracking would need the pixel installed inside Humanitix). LinkedIn needs a
  numeric conversion ID from Campaign Manager, in
  `PUBLIC_LINKEDIN_TICKET_CONVERSION_ID`; it must be an event-based conversion,
  not a URL rule, since the destination is off-site. A `fired` flag stops a
  double-click counting twice. Verified in the browser against the real markup:
  clicking the nested `<span class="dot">` inside a CTA still fires (the
  listener uses `closest()`), the second click is ignored, and non-ticket links
  don't fire. Ticket links open in a new tab, so the page is never unloaded and
  the beacons always have time to send.
- **2026-08-17 (privacy policy)** — Section 8 gained a paragraph naming Google
  Analytics, Meta and LinkedIn as measurement providers, describing what they
  collect (pages viewed plus the ticket click-through), with opt-out links and a
  pointer to the overseas-disclosure clause (6.5) — APP 5 needs the providers
  named once the pixels are live. **This is the one place the legal copy has been
  changed without Cat supplying the words**; if conversion tracking is ever
  widened, this paragraph needs widening with it. Dates updated on Cat's
  instruction: last reviewed **17 August 2026**, in both the eyebrow and the
  foot of the page. The eyebrow's "Scheduled Review" was 19 May 2026 — already
  in the past — and has been rolled to 17 August 2027; effective date stays
  19 May 2025.
  **No consent banner, by Cat's decision (2026-08-17): the site targets the
  Australian market only**, where the pixels firing on load with a disclosed
  policy and browser-level controls is the standard pattern. If humAIn ever
  advertises into the EU or UK, a consent gate becomes necessary before the
  pixels may fire.
- **2026-08-27 (ACA logo)** — The ACA listing in `src/utils/partners.ts` was
  added without a logo file; it now has one, so it renders a logo panel on
  `/partners` and appears in the homepage "Our partners." strip (the strip
  filters to entries with a `logo`). Source was `ACA.png` from Cat's Drive
  folder — the full lockup (mark plus "Advertising Council Australia"
  wordmark), black, on a 2000×2000 canvas that was mostly empty space, which
  would have rendered tiny inside the 200px white logo panel. It was trimmed to
  the artwork and white converted to transparent alpha, matching the other
  files in `public/images/logos/` (all RGBA), and saved as
  `Advertising_Council_Australia.png` (800×467, 47KB). The Drive folder also
  holds abbreviation-only and reversed/white variants; the black full lockup is
  the right one while the logo panel is white. The listing still has no `url`,
  so its card shows no "Visit …" link.
- **2026-09-17 (homepage copy run)** — Two blocks of Cat's copy added to the
  homepage, shipped as PRs #50 and #51 and live on www.humain.au the same day.
  **Hero** (`src/components/Hero.astro`): a `.hero-days` block under the
  existing "Two days…" sentence, one entry per day, each with its date line
  ("13 October · Single-stream conference", "14 October · Select your
  workshops") as a mono label above the description. The two hero buttons
  became "Get tickets" and "Explore the programme →". **About**
  (`src/components/About.astro`): "One room. A shared frame of reference." as a
  subhead plus four paragraphs under the "Most events pick a lane" line, and
  the section CTA swapped to "Explore the programme →". The closing line was
  revised by Cat mid-session to "…when we share an altitude", which ties back
  to "different altitudes" in the block's first paragraph. All copy supplied by
  Cat and used verbatim; the only judgement calls were layout (date-to-day
  pairing, subhead vs body, alignment). The About block's first version was
  centred; it was left-aligned, then had its width cap dropped so the text
  flows the full width of the wrap (PRs #51 and #52) — see the decision log.
  **Lineup section** (`src/components/Lineup.astro`, PR #53) — "Meet the people
  leading AI adoption" plus two paragraphs and four speaker cards, placed
  between the mid-page pulse band and the partners strip. It replaced the
  six-card "The voices." section, which came off the homepage with its
  component deleted. **Featured four** (PR #55) — Cat picked Lucinda Barlow,
  Robin Forbes, Tea Uglow and Kate Westgate for the cards. Set through the
  `featured` flag on the speaker entries rather than by naming anyone in
  `Lineup.astro`, so the homepage four stay changeable from Keystatic without a
  code edit. Kate Westgate gained the flag; Bridget Cleary, James Caldwell and
  Marie Conley lost it and dropped back into `/voices`, which is otherwise
  unaffected. Five PRs shipped to production in the session: #50, #51, #52,
  #53, #55 (plus #54, docs). The **"+ 36 more being announced"** note beside the lineup link was
  queried and **confirmed by Cat on 2026-09-17** — it stays as written, with no
  change to the figure.
- **2026-09-18 (speakers)** — **Adam Krass** (Product Lead, Mutinex) added from
  Cat's assets folder; bio verbatim, photo processed to the directory's
  convention (1254×1254 PNG at 1.7MB in, 1000×1000 JPEG at 172K out),
  `featured: false`. **`/voices` made alphabetical** by first name (PR #58) —
  see the decision log. **EDITING.md corrected** in the same pass: it told
  editors Order controls the speakers page (it no longer does), that Name
  becomes a URL slug like `/voices/jane-doe` (speakers have no individual
  pages — that route does not exist), and it still promises keynotes render
  larger at the top of the lineup, which nothing implements. **Correction (2026-09-18):** the query cited "/voices
  renders 23", which was wrong — a bad grep undercounted. `/voices` carried 36
  active speakers at the time (37 once Adam Krass was added), so the note was
  not as inconsistent as it was made to sound. Count speakers with the rendered
  `.voice` elements or the active-and-current-year entry count, not a grep on
  the class attribute.
- **2026-09-30 (speakers)** — **Sneha Rathod** (Head of AI Capabilities &
  Solutions, SBS) added as a speaker and to the *Who Does AI Think We Are?*
  panel (`speaker`, `speakers` and `photos` on the schedule entry). Bio
  verbatim from Cat; `featured: false`, `order: 48`. Source photo
  (`Sneha Profile V2.png`, 864×1184) cropped square from the top-left offset
  y=190 — which also removes the sparkle mark in its bottom-right corner — and
  saved as an 800×800 JPEG at 116K. No `sessionType` or `themes` changes.
- **2026-10-01 (speakers)** — **Jason Ross** (Founder and digital innovation
  leader, Time Under Tension) added as a speaker and to the workshop *Build an
  Agent You Can Trust: Time Under Tension* (`speaker`, `speakers`, `photos`).
  Bio verbatim; `featured: false`, `order: 49`. Photo cropped square from a
  5760×3840 original and saved as an 800×800 JPEG at 61K. **Not applied:** Cat
  also pasted a different workshop description ("practical session on building
  AI agents… approachable") and an "About Time Under Tension" blurb. The
  existing description ("the advanced track", assumes hands-on AI experience)
  contradicts it, so it was left untouched pending Cat's call.
- **2026-10-07 (speakers)** — **Aaron Michie** (Director, Global Marketing
  Operations & Strategic Programs, Foxtel / DAZN) added as a speaker; he was
  already on *The Future CMO* panel. Bio verbatim from Cat; `featured: false`,
  `order: 50`. The panel row still reads "DAZN Media" for his company and the
  speaker role reads "Foxtel / DAZN" — Cat said to leave the company as is.
  Headshots for Aaron, Tea Uglow and Bridget Cleary were replaced with
  higher-resolution versions (resized to 1200px max, re-encoded to JPEG with
  metadata stripped — Tea's original carried GPS data). Tea's description text
  had its typos fixed (`we use AI`, `AI`, a double space). Pronouns are Tea's
  own and were left exactly as supplied ("Their first"). Not
  applied to Tea's speaker bio: the text Cat pasted was treated as the session
  description, so her existing bio is unchanged.
- **2026-10-07 (partners)** — **ACAM** supporting-association description
  replaced with new copy from Cat, verbatim, in `src/utils/partners.ts` (two
  paragraphs: "helps marketing realise the value of AI…" and "We believe in a
  future where AI enables better marketing…"). It replaces the earlier
  three-paragraph text ("turn AI ambition into practical action…"). The copy
  opens "Australian Centre for AI in Marketing (ACAM)" with no leading "The",
  as supplied. Merged in PR #70.
- **2026-10-07 (homepage)** — **Countdown** added to the hero, between the
  ticket buttons and the pulse line (`src/components/Countdown.astro`, used in
  `Hero.astro`). Four progress rings (days, hours, mins, secs) in the brand
  colours, modelled on the Loop coming-soon template Cat pointed to. Counts down
  to the opening, 13 Oct 2026 09:00 Sydney time (`EVENT_START` in
  `src/config.ts`); from then it reads "humAIn 2026 is on now" and it hides
  after 5pm on 14 Oct (`EVENT_END`, Cat's call). Without JavaScript only the
  "Doors open 13 October · Sydney" line shows. The days ring fills against a
  100-day window. "Above the pulse line" was read as the hero's pulse band, not
  the second one after the Audience section. Checked in the dev server; **not
  yet checked at phone width**. Merged in PR #71.
- **2026-10-14 (homepage)** — **Countdown removed** from the hero (Cat's call;
  the conference is on). Deleted `src/components/Countdown.astro`, its use in
  `Hero.astro`, and the now-unused `EVENT_START` / `EVENT_END` in
  `src/config.ts`. Supersedes the 2026-10-07 countdown entry above.
- **2026-10-14 (tickets removed)** — All ticket buttons and links removed from
  the site (Cat's call): nav, hero, footer, every section CTA, FAQ, programme
  and session pages, plus the early-bird notes beside them. Also removed: the
  `TicketsProgramme` and (unused) `Tickets` components, the homepage tier
  price cards in `Conference.astro` (the section itself stays), and the price
  boxes on session pages. `TICKET_URL` / `src/data/tickets.ts` are kept for
  re-use. **Still present:** Offer entries in the Event JSON-LD
  (`BaseLayout.astro`) and "Register" links inside two news articles'
  body copy (editor content). To bring tickets back, restore from git history.
- **2026-10-14 (homepage)** — New band directly under the hero
  (`src/components/SubscribeRegister.astro`): pink newsletter panel with Cat's
  wording verbatim plus a Subscribe button (opens the same MailerLite popup
  as the bottom Newsletter section), beside a **Register for humAIn 2027**
  form (name + email, via Web3Forms to `admin@humain.au`, subject "Register
  for humAIn 2027"). Fields and the success/error messages reuse the Contact
  form's. **Not yet checked visually** (browser screenshots came back blank) or
  at phone width.
- **2026-10-08 (ticket pills)** — Coloured ticket pills added to the home and
  programme pages, all linking to `TICKET_URL`. Home: *Secure your ticket* under
  the "What AI means" box (`About.astro`) and *Buy now* under "Who humAIn is
  for" (`Audience.astro`). Programme: *Buy now* inside the Day 01 box and
  *Secure your place* inside the Day 02 box at the top of the page, plus
  *Secure your spot* under Day one, Round tables and Day two. Colours alternate
  orange, pink and green via a new `btn-pop` class in `global.css`; on hover
  each swaps to its opposite (orange to blue, pink and green to each other —
  "opposite" read as complementary, with blue standing in for orange's partner).
  White text on the orange and green is on the low side for contrast. Seen at
  phone width only. Merged in PR #76. Also, the programme row pill changed
  from "FULL SESSION →" to "SESSION DETAIL →" (PR #75).

- **2026-10-10 (essay not showing)** — Publishing "No winning square: the brand
  risk of AI agents and trust" didn't appear on the site because the build was
  failing, so Netlify kept serving the previous deploy. Editing the essay's
  title in Keystatic created a second `.mdoc` under the new slug and left the
  old one behind; the old copy closed its table with `{% table /%}` instead of
  `{% /table %}`, which fails the Astro build. Fixed by deleting the stale copy
  and its images (PR #78); the "-and-trust" entry is the one kept. Lesson for
  editors: changing an entry's title in Keystatic can leave a duplicate behind,
  and a published item that doesn't appear usually means a failed Netlify build.
- **2026-10-11 (partners)** — **Centre House** added to `src/utils/partners.ts`
  as *Photography and Videography Partner*, last in the main partners list, so
  it shows on `/partners` and in the homepage "Our partners." strip. Logo
  (`public/images/logos/Centre_House.png`, 400×500) is the version Cat sent: a
  white chair and wordmark on a **green background**, so it will show as a green
  block inside the usual white logo tile. A transparent or white-background
  version would sit better. No write-up or website URL yet, so the card is logo,
  role and name only, like Creative Natives. Accent is yellow, my pick (Cat
  can change it). **Not yet seen in a browser** (the preview pane blocked
  localhost); checked only that the entry and logo render in the page HTML.
- **2026-10-22 (manifesto page)** — `/manifesto` built from the design handoff
  (`design_handoff_manifesto`): 11 principles with stand / margin notes / added
  lines, "The twelfth" proposals, and a sign-and-wall block. Files:
  `src/pages/manifesto.astro` (markup, styles, client script),
  `src/data/manifesto.ts` (principle copy, verbatim from the prototype),
  `src/pages/api/manifesto.ts` + `src/utils/manifestoStore.ts` (API and
  storage), `@netlify/blobs` added as a dependency. "Manifesto" added to the
  Media nav group and the footer's Media column. Build is green and the API was
  exercised with curl (toggle, note, line, proposal, sign, duplicate sign,
  cross-origin 403). **Not seen in a browser** — the preview pane blocks
  localhost and the Chrome extension did not respond — so layout, the
  select-to-annotate pill and phone width are unchecked. Error strings added
  that were not in the handoff: "Couldn't save that. Please try again.", "Select
  a sentence from the principle.", "You've already signed.", "That's a lot of
  posting. Try again later." Open: no moderation (posts go live, per the
  handoff); posts capped at 40 per visitor; page not yet in the sitemap
  priority/OG image; needs a check on the deployed Netlify site that Blobs
  writes persist.
- **2026-10-16 (2026 gallery photos)** — 13 Day one photographs from Cat's Drive
  folder (`P1158080`–`P1169729`, 8–25MB originals) added to the `gallery`
  collection as `src/content/gallery/humain-2026-*.yaml`, images in
  `public/images/gallery/humain-2026-event/`, resized to a 1600px long edge at
  JPEG q82 (**5.0MB total**, matching the 2025 set). They appear on the existing
  `/gallery` page at `order: 29–41`, after the 2025 images; no new page or
  schema field was needed. `featured: false`, so the homepage bento is
  unchanged. **Alt text only, no captions** — the alt text describes what is
  visible and names nobody; captions show on the page and so are Cat's to
  supply. There is no year field, so 2025 and 2026 photos are mixed in one
  list: leading with 2026 means lowering their `order`, and featuring any of
  them on the homepage means ticking `featured`. Open question 2 (real gallery
  photos) is now answered for 2026. Seen in a browser only as far as images
  loading at the right dimensions; the grid itself was not checked visually.
- **2026-10-16 (2026 gallery page)** — `/gallery/2026` added
  (`src/pages/gallery/2026.astro`), showing only the 13 Day one photos. The
  gallery collection gained an optional `year` field (Zod + Keystatic, "Edition
  year"); the 13 entries carry `year: 2026` and the page filters on it. Editors
  add future 2026 photos by setting that field. `PageHeader`'s `lede` became
  optional; the lede is Cat's, "The humAIn community 2026". The h1 "humAIn 2026." and the
  meta title/description (adapted from `/gallery`'s) are my wording, to confirm.
  The page is not linked from anywhere yet, and the photos still also appear on
  `/gallery`.
- **2026-10-23 (manifesto v2)** — `/manifesto` rebuilt to the v2 handoff
  (`Manifesto v2.dc.html`) on `feature/manifesto-v2`. New: numbered section
  index (01–06), "The eleven" jump list with live counts, draggable quote board
  (Scatter / Tidy, saved in localStorage, tap jumps to the principle), accent
  panel per principle, "Where the room stands" ranking, pill signatory wall.
  Five quotes and their citations (Ross Colebatch, Matt Jones, Hilary Badger,
  Rhys Delios Callanan, Tea Uglow) came from the prototype and are verbatim —
  Tea's P10 quote has no closing full stop and its words repeat P7's last
  sentence, as supplied. Build green; API re-tested with curl. **Still not seen
  in a browser**, so the board's drag behaviour, panel colours, annotate pill
  and phone width are unchecked. Not built from the handoff: IP rate-limiting
  (only the 40-posts-per-visitor cap exists).
- **2026-10-23 (manifesto intro)** — First paragraph under the `/manifesto`
  headline replaced with Cat's new copy ("When the automobile arrived…"),
  verbatim. It keeps her mixed apostrophes: straight in "didn't", curly in
  "we’re" — fix only if she asks. The old paragraph ("We didn’t get decades to
  build the roads…") is gone from the site; the same words are still in the v1/v2
  handoff files.
- **2026-10-23 (manifesto principle 8)** — Title changed from "Pay and credit the
  people who make the work possible." to "Pay your dues", as Cat supplied it —
  **no full stop**, unlike the other ten titles, which all end in one. Body text
  untouched. Principle 8's title feeds the page heading, "The eleven" index and
  the ranking from one place (`src/data/manifesto.ts`). Open: confirm whether the
  title should end in a full stop, and whether the body ("Name your influences.
  Honour contribution…") should change too.
- **2026-10-23 (manifesto section labels)** — Section kickers renamed on Cat's
  instruction: "02 — The voices" → "02 — Creative POV" and "03 — The principles"
  → "03 — The manifesto". Read as label changes only: the 02 headline ("Pick them
  up.") and its sub-line are unchanged, and the `#voices` anchor keeps its id.
- **2026-10-23 (manifesto principle 6)** — Title changed from "Be a beginner." to
  "Novice mindset". Cat typed it lower-case with no full stop; the first letter
  is capitalised to match the other titles (same as "Pay your dues"), and the
  full stop is left off. Body text untouched.
- **2026-10-23 (manifesto co-created line)** — "This is a co-created manifesto
  for creatives everywhere. Share your POV." added as the last line of the intro
  column on `/manifesto`, under the "Don’t surrender your judgement…" statement
  (Cat chose "under the intro"). Verbatim; the stray closing quote mark in her
  paste was left out. Styled as a small mono label, which is a layout call. The
  three intro paragraphs she pasted alongside already matched the live copy.
- **2026-10-23 (manifesto intro header)** — Cat: header "This is a co-created
  manifesto for creatives everywhere. Share your POV", body below "Don’t
  surrender your judgement…" — and, after a first attempt to move both under
  section 03 was stopped, "intro section". So both stay in the intro column: the
  co-created line is now a display-font header (no closing full stop, as supplied)
  with the "Don’t surrender…" statement beneath it as its body. It replaces the
  small mono label from PR #87. The header's size is my layout call.
- **2026-10-23 (manifesto ranking removed)** — "05 — Where the room stands" (the
  live leaderboard of the eleven by stand count) taken off `/manifesto` "for now"
  on Cat's instruction: markup, styles and the script that sorted it are gone.
  The sign section was renumbered from 06 to 05 so the index has no gap. "The
  eleven" jump list at the top still shows each principle's live count. To bring
  it back, restore from PR #85's version of `manifesto.astro`.
- **2026-10-23 (manifesto "The twelfth" intro)** — "The room decides what stands."
  removed on Cat's instruction; the intro under "What’s missing?" now reads "Eleven
  is where we stopped, not where it ends. Propose what’s missing." Only that page
  copy changed — the line was not in the meta description.
- **2026-10-23 (manifesto quote, Jeremy Somers)** — Added to principle 02 (*Refuse
  the average.*, Cat's choice): "a lot of creative is just a little bit creative,
  and AI is getting really good at being a little bit creative" — Jeremy Somers.
  Verbatim, so lower-case opening and no closing full stop, unlike the other quotes.
  It shows in the principle's panel and as a seventh card on the quote board.
  Layout calls (mine): the card's default board position is bottom right
  (`2: [70, 66, 3]`) and the phone-width board is 1180px tall instead of 1020 to
  fit seven cards. Because it sorts first, the skins of the other cards shift one
  place. Visitors' saved card positions reset once, as the layout changed. Not seen
  in a browser; the new card may overlap Earn belief's.
- **2026-10-23 (manifesto Creative POV section)** — Section 02 reshaped on Cat's
  instruction: the "02 —" label above is gone, **"Creative POV" is now the
  header**, and the body is "Pick them up" (a display-font lead line) followed by
  "Drag the quotes around the board. Tap one to read the principle it belongs to.
  Submit your own." The old "Pick them up." headline had a full stop; Cat's text
  has none, so none is shown. **Open:** (1) "Submit your own." promises a way to
  submit quotes — **nothing on the page does that yet**; it is not built.
  (2) The remaining section labels read 01, 03, 04, 05 — a gap where 02 was.

- 2026-10-23 — **Submit a quote on /manifesto.** New "Submit a quote" button
  beside Scatter/Tidy opens a small form (quote, optional "who said it"); the
  quote joins the Creative POV board as a draggable sticker for everyone. API
  action `quote` (max 200 chars, curly quotes stripped, counts toward the
  40-post cap, `hidden: true` in the blob hides one). Visitor stickers have no
  principle link, so tapping them does nothing. Their drag positions are saved
  in the same localStorage key. Also: the "Add a line" placeholder is now "One
  sentence. Make it count." (was "…Say it plainly."). Closes the open item on
  "Submit your own." **Open:** the form's own wording ("Your quote", "Who said
  it? (optional)", "Add to the board →") is placeholder UI copy — Cat to
  confirm. Not yet viewed in a browser.
- 2026-10-23 — **Section numbers removed on /manifesto.** The "01 —", "03 —",
  "04 —" and "05 —" prefixes are gone from the eyebrow and section labels
  (they now read "A manifesto for creatives in the AI era", "The manifesto",
  "The twelfth", "Sign"). Principle numbers 01–11 are unchanged. Closes the
  label-gap open item.
- 2026-10-23 — **Principle 11 trimmed.** Removed the last sentence, "It’s when
  people go quiet that leaders should worry." The body now ends "…what happens
  next?" Any margin note anchored to the removed sentence stops highlighting
  (notes are kept, just no longer matched).
- 2026-10-27 (speakers) — **Tim de Sousa** (Partner; Co-founder – Sabirus
  Advisory) added as a speaker. Role and bio verbatim from Cat (three
  paragraphs; curly quotes around ‘Agile 50’ kept as supplied); `featured:
  false`, `order: 51`. Photo (`Tim de Sousa.png`, 700×693) cropped square and
  saved as a 693×693 JPEG at 82K. Not added to any schedule session — none was
  named. No `sessionType` or `themes` set.
- 2026-10-23 — **/manifesto intro: paragraph breaks and copy.** The two intro
  paragraphs are now four, per Cat's text. Changes: "transforming our working
  lives **at pace** while the destination keeps shifting"; added "Stuff worth
  making." to the last paragraph. The first paragraph keeps its straight
  apostrophe in "didn't" exactly as supplied (the rest of the page uses curly).
- 2026-11-20 — **Mandie van der Merwe quote added to principle 01.** Text exactly
  as Cat corrected it: "…really is joy; the joy of connecting with people,
  the joy of an idea, the joy of making that lateral leap." (first version
  was supplied without punctuation); cite "Mandie van der Merwe, Chief Creative Officer, Saatchi &
  Saatchi, AWARD chair". It also appears on the Creative POV board as an eighth
  sticker (default spot top right, may overlap one card until dragged/Tidy);
  mobile board height raised 1180 → 1340px to fit. Cite is long — check how
  the sticker footer wraps. Not viewed in a browser.
- 2026-12-11 — **2027 dates in search text, event markup, FAQ and footer.**
  Per Cat: humAIn 2027 is 20 and 21 October 2027, flagship conference 21
  October at The Collider, Tech Central, 477 Pitt Street, Sydney. Default page
  title and description, homepage Event JSON-LD (dates only, no times; a
  flagship-conference subEvent on 21 Oct; ticket offers and the 250 capacity
  removed until 2027 tickets exist; keynotes only from year-2027 speakers),
  /faq header and summary, six FAQ answers, and the footer venue line now say
  2027. New `EDITION_VENUE` / `EDITION_VENUE_LINE` in `src/data/venue.ts`;
  `VENUE` / `VENUE_LINE` stay as the 2026 venue for the 2026 programme pages.
  **Open:** what happens on 20 Oct and where; times; 2027 ticket FAQ (still 2026
  prices and day order); share image `og-default.jpg` still reads "13–14
  October 2026"; whether Stone & Chalk is named for 2027.
- 2026-12-11 — **FAQ rewritten for 2027.** Cat confirmed 20 Oct 2027 is
  workshops and masterclasses (venue not given); 21 Oct is the flagship
  conference at The Collider, Tech Central. FAQ now opens with dates, venue and
  ticket status in plain text. Removed: "best AI event in Sydney", SXSW, "Is
  2026 the first year", "What's included in a two-day pass", "Group discounts"
  (2026 pass and team details, to come back once 2027 tickets are confirmed).
  Added: what people discuss (2026 examples, checked against the schedule
  data), technical background, whether registering books a place. "What is
  humAIn" now covers who runs it. Event JSON-LD has a workshops subEvent on 20
  Oct with no location.
- 2026-12-11 — **Belinda Cusack removed from the site** (Cat's request): About
  page founder card, About copy, terms contact name, privacy officer email
  (now admin@humain.au) and her team photo. The 2026 B&T media-partner news
  item still names and quotes her; left pending Cat's call. Thinkerbell's Matt
  Plant session is described as a workshop (Cat). 2027 workshop venue TBC.

- 2026-12-11: Added a "What is humAIn Labs?" FAQ entry (monthly series at Stone & Chalk, next one February 2027), from Cat's own description.
- 2026-12-14: Added a "Speaking" group of six FAQ entries (Cat's wording): independent speakers, pitch deadline 29 July 2027, pitch video, payment, recordings, how to pitch. Reworded the partners, speakers, programme and workshops pages so 2026 reads as past.

- 2026-12-17 — **2027 super early bird on sale (branch `ctrl-shift-tickets`, not yet merged).**
  `TICKET_URL` now points at Ticket Tailor (the Humanitix page returns 404).
  Homepage save-the-date band, two ticket FAQs and the /faq facts line say
  tickets are on sale ($495 conference, $695 both days, plus GST). CTRL SHIFT
  media release added as a News entry with `draft: true`. Merge when the
  release goes out. Per Cat: super early birds capped at 25 in total (set on the Ticket Tailor
  event; raise it before releasing further tickets); workshops at Tech Central,
  conference at The Collider; Terms moved to 2027 and tickets non-refundable.
  News draft venue wording matches. **Open:** no ticket offers in the Event
  markup yet.

- 2026-12-17 — **Firehose notes made plainer** (Cat, branch `firehose-plainer-notes`).
  No rounded-off closing line, no "we'd ask" or "we'd want to see" (the checker
  now rejects these), direct statements, 30 to 60 words. Cat's before and after
  edit is in the prompt. Applies to notes written after it is merged.

- 2026-12-17 — **Homepage Expressions of Interest and hero tidy** (Cat, branch
  `ticket-notes-full-width`). The Register form is now "Expressions of Interest
  for humAIn" with Register / Submit a session idea / Partner with us / Suggest a
  speaker or topic, plus an optional message; the choice is the email subject.
  Hero logo centred on the conference detail, two intro paragraphs joined, ticket
  notes full width.
