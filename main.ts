// mkfn-boost_x_daily_10: entry program for make.fun's boost-x-daily-20261212-2000 bounty (Node 22, stdlib only).
//
// The entry is up to 4 quote posts on X from @postduluaja, each quoting a different make.fun post in this bounty's
// pool (from floor post 2130517402744131860 on). This program checks POSTS.json, then copies it to the output folder.
//
// Outside the grader: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const MAX_POSTS = 4;
const STATUS_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}\/status|i\/web\/status)\/(\d{1,20})(?:[/?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json: ${message}`);
  process.exit(1);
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
for (const item of posts) {
  if (typeof item !== 'string') fail(`not a string: ${JSON.stringify(item)}`);
  const m = STATUS_URL.exec(item.trim());
  if (!m) fail(`not an x.com status URL: ${item}`);
  if (ids.has(m[1])) fail(`post ${m[1]} is listed twice`);
  ids.add(m[1]);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
console.log(`POSTS.json ok: ${ids.size} post(s)`);
