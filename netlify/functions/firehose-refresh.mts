/**
 * Firehose scheduled refresh.
 *
 * THE SCHEDULE IS THE ONE SETTING BELOW. It runs once a day at 19:00 UTC,
 * which is 6am in Sydney during daylight saving (AEDT) and 5am from April to
 * October (AEST). Netlify schedules are cron lines in UTC. Other options:
 *   twice a day, 6am and 2pm AEDT:   '0 19,3 * * *'
 *   four times a day (6, 10, 2, 6):  '0 19,23,3,7 * * *'
 * If you change it, change REFRESH_LABEL in src/data/firehose.ts to match, and
 * STALE_MS in src/utils/firehose/refresh.ts if the gap gets longer than a day.
 *
 * Each run fetches every source, saves the snapshot and writes any
 * "Why this matters" notes that are due. Scheduled functions have 30 seconds,
 * so the run works to a 26-second budget and leaves the rest for the next run.
 *
 * Scheduled functions only run on the published site, not on deploy previews.
 */
import type { Config } from '@netlify/functions';
import { runRefresh } from '../../src/utils/firehose/refresh';

export default async () => {
  const report = await runRefresh({ budgetMs: 26000 });
  console.log('firehose refresh', JSON.stringify(report));
  return new Response(JSON.stringify(report), { headers: { 'content-type': 'application/json' } });
};

export const config: Config = {
  schedule: '0 19 * * *',
};
