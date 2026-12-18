# DnD-Creator – Design

## Intent
Personal D&D 5e / 5.5e (2024) character builder for a single user. Sources can be toggled,
characters are built step by step with rules-aware calculations, a guided background
workshop (optionally AI-assisted) helps get into character, and the result exports to
Foundry VTT (incl. Forge VTT, which hosts Foundry).

## Goals
- Toggleable **source packs**, each tagged with edition (5e 2014 / 5.5e 2024) and category
  (Core, Expanded, Legacy/Noncore, Third-party, Homebrew).
- Bundled open content only: **SRD 5.1** and **SRD 5.2** (CC-BY-4.0), optional fetch of
  open third-party content via the **Open5e API**.
- **Import** of user-supplied JSON source packs (homebrew, own transcriptions). Warnings
  when mixing editions/legacy content.
- Guided builder: edition → species/race → class & subclass → ability scores (point buy,
  standard array, roll) → background & feats → equipment → spells. Live derived stats
  (mods, proficiency, AC, HP, saves, skills, spell DC/attack). Level-up flow.
- **Background workshop**: guided prompts (origin, bonds, flaws, secrets, goals). With the
  user's own Claude API key: AI follow-up questions and an in-character interview with
  feedback on consistency.
- Extras: printable character sheet, name/idea generator, build hints (weak saves etc.).
- **Foundry export**: JSON in dnd5e system actor format (usable via "Import Data") plus a
  small Foundry module that imports the file and links spells/items to compendium entries.

## Non-goals (for now)
- Accounts, server, multi-user sharing. Homebrew creation tools (later; will write the
  same pack format).
- Bundling copyrighted books (PHB, Tasha's, Xanathar's, WoW sourcebook) or scraping
  D&D Beyond / 5etools / unauthorized copies.

## Anti-goals
- Data loss: characters live in browser storage and must be exportable/importable as files.
- Silent rules mixing: the user must see which source every option comes from.

## Approaches
1. **Static browser app (React + TypeScript + Vite), local storage** – picked. No server,
   free hosting (GitHub Pages), fits single-user use.
2. Desktop app (Electron/Tauri) – heavier, no real benefit for one user.
3. Web app with backend/accounts – needed only for a group; out of scope.

## Decisions (builder's calls, stated to user)
- Stack: React, TypeScript, Vite, Zustand (state), Vitest (tests). Storage: IndexedDB/localStorage.
- AI: Anthropic Messages API called from the browser with a user-provided key, stored
  locally only; features degrade gracefully without key.
- Foundry: target current dnd5e system (v4/v5 data model) actor schema.

## Left to the builder
- Exact internal pack schema, UI layout and styling, scope of the SRD data import scripts.
