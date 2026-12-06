#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [, , raw, out] = process.argv;
if (!raw || !out) {
  console.error("usage: node scripts/extract-html.mjs <raw-mcp-json> <out.html>");
  process.exit(1);
}

const mcp = JSON.parse(readFileSync(raw, "utf8"));
const text = mcp.content?.find((c) => c.type === "text")?.text;
if (!text) throw new Error(`No text payload in ${raw}`);
const payload = JSON.parse(text);
const html = payload.html ?? payload.content;
if (!html) throw new Error(`No html in ${raw} (keys: ${Object.keys(payload)})`);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);

const dataImages = html.match(/data:image\/[a-z+]+;base64/g) ?? [];
const imgTags = html.match(/<img[^>]*>/g) ?? [];
const externals = [...new Set(html.match(/https?:\/\/[^"' )]+/g) ?? [])].slice(0, 20);

console.log(`wrote ${out}`);
console.log(`  html chars: ${html.length}`);
console.log(`  data images: ${dataImages.length}`);
console.log(`  img tags: ${imgTags.length}`);
console.log(`  external urls: ${externals.length}`);
if (externals.length) console.log(externals.map((u) => `    ${u}`).join("\n"));
