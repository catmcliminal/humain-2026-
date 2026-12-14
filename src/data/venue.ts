/**
 * The 2026 venue, as a schema.org Place (2026 programme and workshop pages).
 *
 * Single source of truth for structured data: the conference Event JSON-LD in
 * `BaseLayout.astro` and the per-session Event JSON-LD on `/programme/[slug]`
 * both use this, so a venue change lands in both at once.
 *
 * Prose mentions of the venue (the FAQ entries, `/faq`, the meta descriptions,
 * the partners copy) are deliberately NOT generated from this — they are
 * written sentences, not data — but they do need updating by hand if the venue
 * moves. Search for "Stone & Chalk" to find them.
 *
 * `VENUE_LINE` is the one exception: the short where-line shown in the footer
 * and on /programme. It is a label rather than a sentence, so it is worth
 * having in one place.
 */
export const VENUE_LINE = 'The Collider and Stone & Chalk, 477 Pitt Street, Sydney';
export const VENUE = {
  '@type': 'Place',
  name: 'Stone & Chalk Tech Central (The Collider)',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '477 Pitt St',
    addressLocality: 'Haymarket',
    addressRegion: 'NSW',
    postalCode: '2000',
    addressCountry: 'AU',
  },
} as const;

/**
 * The venue for the edition being promoted (humAIn 2027), as a schema.org
 * Place. Used by the homepage Event JSON-LD in `BaseLayout.astro`. The 2027
 * flagship conference (21 October 2027) is at The Collider, Tech Central.
 * `VENUE` and `VENUE_LINE` above stay as the 2026 venue, because the 2026
 * programme and workshop pages still use them.
 */
export const EDITION_VENUE_LINE = 'The Collider, Tech Central, 477 Pitt Street, Sydney';
export const EDITION_VENUE = {
  '@type': 'Place',
  name: 'The Collider, Tech Central',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '477 Pitt St',
    addressLocality: 'Haymarket',
    addressRegion: 'NSW',
    postalCode: '2000',
    addressCountry: 'AU',
  },
} as const;
