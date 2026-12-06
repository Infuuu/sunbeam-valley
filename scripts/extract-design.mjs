#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const mcp = JSON.parse(readFileSync(".stitch/design-systems.json", "utf8"));
const text = mcp.content?.find((c) => c.type === "text")?.text;
if (!text) throw new Error("No design system payload");
const payload = JSON.parse(text);
const ds = payload.designSystems?.[0];
if (!ds) throw new Error("No design system found");

mkdirSync(".stitch", { recursive: true });
writeFileSync(".stitch/design-system.json", JSON.stringify(ds, null, 2));

const theme = ds.designSystem?.theme ?? {};
if (theme.designMd) writeFileSync(".stitch/DESIGN.md", theme.designMd);

const lines = [
  `# ${ds.designSystem?.displayName ?? "Design system"}`,
  "",
  `- asset: \`${ds.name}\``,
  `- color mode: ${theme.colorMode ?? "?"}`,
  `- headline font: ${theme.headlineFontFamily ?? "?"}`,
  `- body font: ${theme.bodyFontFamily ?? "?"}`,
  `- label font: ${theme.labelFontFamily ?? "?"}`,
  `- roundness: ${theme.roundness ?? "?"}`,
  `- design.md: ${theme.designMd ? `.stitch/DESIGN.md (${theme.designMd.length} chars)` : "none"}`,
];

const colors = theme.namedColors ?? {};
const entries = Object.entries(colors);
if (entries.length) {
  lines.push("", "## Named colors", "");
  for (const [name, value] of entries) lines.push(`- ${name}: \`${value}\``);
}

const tokens = ds.designSystem?.designTokens;
if (tokens) {
  writeFileSync(".stitch/design-tokens.json", tokens);
  lines.push("", `- design tokens: \`.stitch/design-tokens.json\` (${tokens.length} chars)`);
}

writeFileSync(".stitch/design-summary.md", lines.join("\n") + "\n");
console.log(lines.join("\n"));
