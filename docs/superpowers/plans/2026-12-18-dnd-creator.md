# DnD-Creator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Browser-based, single-user D&D 5e/5.5e character builder with toggleable source packs, guided (optionally AI-assisted) background workshop, and Foundry VTT export + import module.

**Architecture:** Static React SPA. All rules content lives in normalized *source packs* (JSON). A pure-TS rules engine derives stats from a `Character` + enabled packs. UI is a step wizard over a Zustand store persisted to localStorage. Exporters are pure functions `Character -> file`. A separate tiny Foundry module (plain JS) consumes the export.

**Tech Stack:** Vite, React 18, TypeScript (strict), Zustand (+persist), Zod (pack validation), Vitest + Testing Library, Node scripts (tsx) for data build.

**Spec:** `docs/superpowers/specs/2026-12-18-dnd-creator-design.md`

## Global Constraints
- Bundled content only from SRD 5.1 / SRD 5.2 (CC-BY-4.0) and Open5e-listed open-licensed documents; every pack carries `license` and `attribution`, shown in the Sources page.
- Never bundle PHB/Tasha's/Xanathar's/WoW content; never scrape D&D Beyond/5etools.
- Every selectable option shows its source pack.
- Characters persist locally and are exportable/importable as `.dndc.json`.
- Claude API key stored only in localStorage; app fully usable without it. Default model `claude-sonnet-5-5`.
- UI language: German labels, rules content as provided by pack (English OK).

## Review Focus
- Importing a malformed/foreign JSON pack → clear error, existing packs untouched (Task 2).
- Disabling a pack that the current character uses → character keeps data, shows "source disabled" warning, no crash (Task 4/6).
- Mixing 2014 and 2024 packs → visible edition-conflict warning (Task 2).
- Point buy outside 27 points / scores out of 8–15 → blocked with message (Task 3).
- Spell selection over known/prepared limit → blocked (Task 3/7).

---

## File Structure
```
src/
  model/types.ts          Pack, Species, ClassDef, Subclass, Background, Feat, Spell, Item, Character
  model/schema.ts         Zod schemas for Pack
  packs/registry.ts       load bundled + imported packs, enable/disable, conflicts
  packs/query.ts          getOptions(kind, enabledPacks)
  rules/abilities.ts      modifiers, point buy, standard array, roll 4d6
  rules/derive.ts         deriveStats(character, content) -> DerivedStats
  rules/spells.ts         spell slots, known/prepared limits
  store/characters.ts     Zustand store (characters CRUD, persist)
  store/settings.ts       enabled packs, API key
  ai/claude.ts            askClaude(messages, system) via fetch
  ai/prompts.ts           workshop + interview system prompts
  export/foundry.ts       toFoundryActor(character, content)
  export/file.ts          download/import .dndc.json
  ui/...                  pages + wizard steps
data/packs/*.json         generated packs
scripts/build-packs.ts    Open5e -> pack JSON
foundry-module/           module.json, scripts/import.js
```

### Task 1: Scaffold + domain types + pack schema
**Files:** project scaffold, `src/model/types.ts`, `src/model/schema.ts`, `src/model/schema.test.ts`
**Produces:** `type Edition = '2014'|'2024'`; `type PackCategory = 'core'|'expanded'|'legacy'|'thirdparty'|'homebrew'`; `interface Pack { id; name; edition; category; license; attribution; species: Species[]; classes: ClassDef[]; subclasses: Subclass[]; backgrounds: Background[]; feats: Feat[]; spells: Spell[]; items: Item[] }`; every entity has `id`, `name`, `packId`, `description`. `ClassDef { hitDie: 6|8|10|12; savingThrows: Ability[]; skillChoices: {count; from: Skill[]}; spellcasting?: {ability; progression:'full'|'half'|'third'|'pact'; preparation:'known'|'prepared'}; features: {level; name; description}[]; subclassLevel }`. `Character { id; name; edition; speciesId; classes: {classId; subclassId?; level}[]; backgroundId; abilityMethod; baseScores: Record<Ability,number>; bonuses: Record<Ability,number>; skillProficiencies; featIds; spellIds; inventory: {itemId; qty; equipped}[]; story: Story; createdAt }`. `parsePack(json: unknown): Pack` (throws ZodError).
- [ ] Scaffold Vite React-TS, add deps, `npm test` runs Vitest.
- [ ] Test `schema.test.ts`: valid minimal pack parses; pack missing `edition` throws; unknown category throws.
- [ ] Implement types + Zod schema; tests pass; commit.

### Task 2: Pack data build + registry
**Files:** `scripts/build-packs.ts`, `data/packs/srd-2014.json`, `data/packs/srd-2024.json` (+ any further Open5e open documents that map cleanly), `src/packs/registry.ts`, `src/packs/query.ts`, tests.
**Produces:** `loadBundledPacks(): Pack[]`; `importPack(json: unknown): {ok:true; pack}|{ok:false; error:string}`; `editionConflicts(enabled: Pack[]): string[]`; `getOptions<K extends EntityKind>(kind:K, packs: Pack[]): Entity[]`.
- [ ] Script fetches Open5e v2 (`/v2/documents/`, species, classes, backgrounds, feats, spells, items) per document, maps to `Pack`, validates with `parsePack`, writes JSON. If network blocked: fall back to 5e-bits/5e-database SRD JSON.
- [ ] Tests: `importPack('{bad')` → ok:false with message; importPack of pack with duplicate id → ok:false; `editionConflicts([srd2014, srd2024])` returns one warning; `getOptions('spells', [p])` returns only enabled-pack spells.
- [ ] Implement; tests pass; commit (including generated data).

### Task 3: Rules engine
**Files:** `src/rules/abilities.ts`, `src/rules/derive.ts`, `src/rules/spells.ts`, tests.
**Produces:** `mod(score)`, `pointBuyCost(scores): number`, `validatePointBuy(scores): string|null`, `STANDARD_ARRAY=[15,14,13,12,10,8]`, `roll4d6DropLowest(rng)`, `proficiencyBonus(level)`, `deriveStats(c, packs): DerivedStats {scores, mods, profBonus, maxHp, ac, initiative, saves, skills, passivePerception, spellSaveDc?, spellAttack?, spellSlots, cantripsKnown?, spellsKnownOrPrepared?}`, `spellSlots(classes, content): number[]` (multiclass table).
- [ ] Tests: mod(10)=0, mod(15)=2, mod(8)=-1; pointBuyCost of [15,15,15,8,8,8]=27; score 16 in point buy → error; profBonus(5)=3; L1 fighter con 14 → hp 12; L3 wizard int 16 → DC 13, slots [4,2]; Paladin 2/Sorcerer 3 → slots [4,3] (caster level 4); unarmored AC 10+dex.
- [ ] Implement; pass; commit.

### Task 4: Stores + persistence + file import/export
**Files:** `src/store/settings.ts`, `src/store/characters.ts`, `src/export/file.ts`, tests.
**Produces:** `useSettings {enabledPackIds; importedPacks; apiKey; togglePack; addPack; removePack; setApiKey}`; `useCharacters {characters; create(edition); update(id, patch); remove(id)}`; `exportCharacterFile(c): Blob`, `parseCharacterFile(text): Character` (validates).
- [ ] Tests: toggle persists; removing pack in use leaves character intact; round-trip export/parse equals original.
- [ ] Implement; pass; commit.

### Task 5: App shell + Sources page
**Files:** `src/ui/App.tsx`, `src/ui/Layout.tsx`, `src/ui/pages/SourcesPage.tsx`, `src/ui/pages/CharactersPage.tsx`, test.
- [ ] Hash router pages: Charaktere, Quellen, Einstellungen. Sources grouped by category with toggle, edition badge, license/attribution, "Paket importieren" (file input → `importPack`), conflict banner from `editionConflicts`.
- [ ] Test: toggling a pack checkbox updates store; importing invalid file shows error text.
- [ ] Implement; pass; commit.

### Task 6: Builder wizard (edition → species → class → abilities → background/feats → equipment → spells → review)
**Files:** `src/ui/builder/*.tsx` one per step, `src/ui/builder/StatsPanel.tsx`, tests.
- [ ] Each step lists `getOptions` with source badge; options from disabled packs shown on existing chars as "Quelle deaktiviert". StatsPanel renders `deriveStats` live. Ability step offers point buy (validated), standard array, roll. Spell step enforces limits from Task 3. Level-up button adds level and prompts for subclass at `subclassLevel`.
- [ ] Tests: completing wizard for SRD Human Fighter L1 yields character with hp 12 (Con 14); spell step disables selection past limit.
- [ ] Implement; pass; commit.

### Task 7: Background workshop + AI
**Files:** `src/ui/story/Workshop.tsx`, `src/ui/story/Interview.tsx`, `src/ai/claude.ts`, `src/ai/prompts.ts`, tests.
**Produces:** `askClaude({apiKey, system, messages}): Promise<string>` (POST `https://api.anthropic.com/v1/messages`, header `anthropic-dangerous-direct-browser-access: true`, model `claude-sonnet-5-5`); `Story {origin; family; turningPoint; bonds; ideals; flaws; secret; goals; fears; voiceNotes; freeText}`.
- [ ] Workshop: guided sections with helper questions (static list, works offline) + "KI-Rückfragen" button. Interview: AI plays NPCs/scenes based on character sheet + story; "Bewertung" asks AI for consistency feedback (score 1–10 + reasons).
- [ ] Tests: askClaude builds correct request (mock fetch); without key the AI buttons are disabled with hint.
- [ ] Implement; pass; commit.

### Task 8: Extras – print sheet, generators, build hints
**Files:** `src/ui/sheet/PrintSheet.tsx` (print CSS), `src/rules/hints.ts`, `src/ui/tools/Generators.tsx`, tests.
- [ ] `buildHints(c, derived): string[]` — e.g. caster with casting mod < +2, AC < 12 for melee class, no proficient Con/Wis/Dex save → warn.
- [ ] Tests for hints; implement; commit.

### Task 9: Foundry export + module
**Files:** `src/export/foundry.ts`, test, `foundry-module/module.json`, `foundry-module/scripts/import.js`, `foundry-module/README.md`.
**Produces:** `toFoundryActor(c, packs): object` — dnd5e v4+ actor: `{name, type:'character', system:{abilities:{str:{value,proficient}},attributes:{hp:{value,max},ac},details:{biography:{value},alignment}, skills:{ath:{value}}...}, items:[class items (type 'class', system.levels, identifier, hitDice), subclass, race/species ('race'), background, feats ('feat'), spells ('spell', system.level, school, preparation), equipment]}`.
- [ ] Tests: export of L3 wizard has 1 class item with levels 3, spells with correct level, abilities values match.
- [ ] Module: adds "Import DnD-Creator" button to Actors directory; reads file, for each item tries `game.packs` lookup by name+type and uses compendium data when found, else embedded data; creates actor.
- [ ] Commit.

### Task 10: Deploy + README
- [ ] GitHub Pages workflow (`.github/workflows/pages.yml`), `vite base` set; README in German with usage, sources/licensing, Foundry module install (manifest URL or zip).
- [ ] `npm run build` passes; commit; push.
