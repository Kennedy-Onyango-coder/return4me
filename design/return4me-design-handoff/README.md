# Return4me redesign: handoff pack

This folder is the source of truth for the Return4me redesign. It holds the real source code of the 10 mockup artboards, not pictures of them, so every colour, size, spacing value, radius, shadow, animation and line of copy can be copied exactly.

## What's inside

| Path | What it is |
|---|---|
| `CHATGPT_PROMPT_V2_EXACT_PORT.md` | **Use this prompt.** Paste-markup method with exact per-state React references and a pixel-parity check. (The older CHATGPT_MASTER_PROMPT.md is superseded.) |
| `reference/` | Exact rendered markup (jsx and html) of all 43 screens/states, plus states.json. |
| `tools/` | design-parity.mjs and parity.config.mjs. |
| `IMPLEMENTATION_SPEC.md` | The full build spec: how to read the mockup files, the page-to-route-to-component map, shared components, motion list, conflicts where the real app wins, batch plan and acceptance checks. |
| `DESIGN_TOKENS.md` | Colours, fonts, type sizes, radii, shadows, easing and durations, all copied from the mockup. |
| `mockup-source/*.dc.html` | The 10 artboards exactly as designed. Image paths already point to the files in your repo's `public/assets/`. |
| `styles/r4m-ui.base.css` | Every CSS rule from the mockup, merged and scoped under `.r4m-ui` so it can't break pages that haven't been migrated yet. |
| `styles/pages/*.css` | The few rules that differ per page (for example, buttons are 52px tall on Sign in and 46px elsewhere). |

## How to give it to ChatGPT

**Option A (best): ChatGPT connected to your GitHub repo (Codex or ChatGPT with the GitHub connector).**

1. Unzip this pack into your repo so the path is `design/return4me-design-handoff/`.
2. Commit and push it to `main`:
   ```bash
   git add design/return4me-design-handoff
   git commit -m "docs(design): add exact redesign handoff pack"
   git push
   ```
3. Open ChatGPT, select the `Kennedy-Onyango-coder/return4me` repo, and paste the whole of `CHATGPT_MASTER_PROMPT.md`.
4. Let it do one batch at a time. Review the live site after each batch before saying "continue with the next batch".

**Option B: plain ChatGPT chat.** Upload this zip together with the `Return4me Platform Redesign-png.zip` you already have, then paste `CHATGPT_MASTER_PROMPT.md`. ChatGPT can't push to your repo this way, so you'd copy its changes in by hand. Option A is much less error-prone.

## Why the live site doesn't match the mockup yet

Your repo already has a redesign in progress (`docs/redesign-implementation-roadmap.md`, batches 1 to 6A). It treated the **PNG screenshots** as the source of truth and added "styling hooks" on top of the old page structure. Screenshots don't carry exact values, timing or hover states, so the result is an approximation. This pack fixes that: the master prompt tells ChatGPT to rebuild each page's markup and CSS from these source files, keep all existing logic and APIs, and redo the earlier batches where they don't match.

## Keep it in sync

If you change the mockup on the design canvas later, ask Claude to regenerate this pack, replace the folder in the repo, and tell ChatGPT which pages changed.

The 4 photos and the logo used by the mockup are already in your repo's `public/assets/` (logo_wordmark_transparent.png and the `-1440w.webp` versions of the hero, agent-handover and app-user photos); the source files point straight at them.
