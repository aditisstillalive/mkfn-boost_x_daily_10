// mkfn-boost_x_daily_10: entry program for make.fun's boost-x-daily-20261212-2000 bounty (Node 22, stdlib only).
//
// The entry is up to 4 quote posts on X from @postduluaja, each quoting a different make.fun post in this bounty's
// pool (from floor post 2130517402744131860 on). This program checks POSTS.json, then copies it to the output folder:
//   - the file is {"posts": [...]} with 1 to 4 items, each an x.com / twitter.com status URL
//     over https (www. / mobile. / i/web forms, a trailing ?query or #fragment, as the house reads them),
//   - no post id repeats in any form of its address,
//   - no post is make.fun's own (@makefunai), and every named handle is the same account,
//   - a post whose id dates it outside the entry window only prints a warning; it never fails the run.
// The output is the input's bytes unchanged, so both of the grader's runs write the same bytes.
//
// Outside the grader: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_POSTS = 4;
const OPENS = Date.parse('2026-12-12T20:00:00.000Z');
const CLOSES = Date.parse('2026-12-13T20:00:00.000Z');
const HOUSE_HANDLE = 'makefunai';
const STATUS_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:([A-Za-z0-9_]{1,15})\/status|i\/web\/status)\/(\d{1,20})(?:[?#].*)?$/i;

function fail(message: string): never {
  console.error(`POSTS.json: ${message}`);
  process.exit(1);
}

// X ids are snowflakes: the bits above the low 22 are milliseconds since 2010-11-04T01:42:54.657Z.
function postedAt(id: string): number {
  return Number(BigInt(id) >> 22n) + 1288834974657;
}

let raw: string;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`cannot read it from ${BOT_DIR}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(posts)) fail('expected {"posts": [...]}');
if (posts.length < 1 || posts.length > MAX_POSTS) fail(`expected 1 to ${MAX_POSTS} posts, got ${posts.length}`);

const ids = new Set<string>();
let account: string | undefined;
for (const item of posts) {
  if (typeof item !== 'string') fail(`not a string: ${JSON.stringify(item)}`);
  const m = STATUS_URL.exec(item.trim());
  if (!m) fail(`not an x.com status URL: ${item}`);
  const [, rawHandle, id] = m;
  if (ids.has(id)) fail(`post ${id} is listed twice`);
  ids.add(id);

  if (rawHandle) {
    const handle = rawHandle.toLowerCase();
    if (handle === HOUSE_HANDLE) fail(`${item} is make.fun's own post; list your quotes of it instead`);
    if (account && handle !== account) fail(`${item} is by @${rawHandle}, not @${account}: all posts come from one account`);
    account = handle;
  }

  const at = postedAt(id);
  if (at < OPENS || at >= CLOSES) {
    console.warn(`warning: post ${id} dates from ${new Date(at).toISOString()}, outside the entry window`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
console.log(`POSTS.json ok: ${ids.size} post(s)${account ? ` from @${account}` : ''}`);
