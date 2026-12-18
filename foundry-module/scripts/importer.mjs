import { mergeWithCompendium, matchKey, validateExport, findExistingActor, pickMatch } from './lib.mjs';

const MODULE_ID = 'dnd-creator-importer';
const MATCH_TYPES = new Set(['spell', 'weapon', 'equipment', 'consumable', 'tool', 'loot', 'class', 'subclass', 'race', 'background', 'feat']);

Hooks.once('init', () => {
  game.settings.register(MODULE_ID, 'useCompendium', {
    name: 'Mit Compendien verknüpfen',
    hint: 'Zauber, Gegenstände, Klassen usw. werden – falls gleichnamig vorhanden – aus deinen Compendien übernommen (inkl. Aktivitäten, Icons, Automationen).',
    scope: 'client', config: true, type: Boolean, default: true,
  });
  game.settings.register(MODULE_ID, 'featuresFromCompendium', {
    name: 'Klassenmerkmale ebenfalls ersetzen',
    hint: 'Auch Klassen- und Unterklassenmerkmale (Typ feat) mit Compendium-Einträgen verknüpfen.',
    scope: 'client', config: true, type: Boolean, default: true,
  });
});

async function buildIndex() {
  const entries = [];
  // Prefer world/module packs over system packs, so a user's own content wins.
  const packs = [...game.packs].filter((p) => p.documentName === 'Item').sort((a, b) => (a.metadata.packageType === 'system') - (b.metadata.packageType === 'system'));
  for (const pack of packs) {
    const idx = await pack.getIndex({ fields: ['type', 'system.source.rules'] });
    for (const e of idx) {
      entries.push({ key: matchKey(e.name, e.type), rules: e.system?.source?.rules || '', pack, id: e._id, uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}` });
    }
  }
  return entries;
}

async function resolveItems(items, rules) {
  if (!game.settings.get(MODULE_ID, 'useCompendium')) return { items, linked: 0 };
  const withFeatures = game.settings.get(MODULE_ID, 'featuresFromCompendium');
  const entries = await buildIndex();
  let linked = 0;
  const out = [];
  for (const item of items) {
    const isFeature = item.flags?.['dnd-creator']?.feature;
    const hit = MATCH_TYPES.has(item.type) && (!isFeature || withFeatures) ? pickMatch(entries, item.name, item.type, rules) : undefined;
    if (!hit) { out.push(item); continue; }
    const doc = await hit.pack.getDocument(hit.id);
    out.push(mergeWithCompendium(item, doc.toObject(), hit.uuid));
    linked++;
  }
  return { items: out, linked };
}

async function importData(json) {
  const err = validateExport(json);
  if (err) return ui.notifications.error(`DnD-Creator: ${err}`);
  const charId = json.flags?.['dnd-creator']?.characterId;
  const existing = findExistingActor(game.actors, charId);

  const { items, linked } = await resolveItems(json.items, json.flags?.['dnd-creator']?.edition);
  const data = { ...json, items };

  if (existing) {
    const update = await foundry.applications.api.DialogV2.confirm({
      window: { title: 'DnD-Creator Import' },
      content: `<p><strong>${existing.name}</strong> existiert bereits in dieser Welt. Aktualisieren (Werte und Gegenstände ersetzen)? Bei „Nein“ wird ein neuer Actor erstellt.</p>`,
    });
    if (update) {
      await existing.deleteEmbeddedDocuments('Item', existing.items.map((i) => i.id));
      await existing.update({ name: data.name, system: data.system, flags: data.flags });
      await existing.createEmbeddedDocuments('Item', items);
      ui.notifications.info(`DnD-Creator: ${existing.name} aktualisiert (${linked} Einträge mit Compendien verknüpft).`);
      return existing.sheet.render(true);
    }
  }
  const actor = await Actor.implementation.create(data);
  ui.notifications.info(`DnD-Creator: ${actor.name} importiert (${linked} von ${items.length} Einträgen mit Compendien verknüpft).`);
  actor.sheet.render(true);
}

function pickFile() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      await importData(JSON.parse(await file.text()));
    } catch (e) {
      console.error(e);
      ui.notifications.error(`DnD-Creator: Import fehlgeschlagen – ${e.message}`);
    }
  };
  input.click();
}

Hooks.on('renderActorDirectory', (app, html) => {
  if (!game.user.can('ACTOR_CREATE')) return;
  const root = html instanceof HTMLElement ? html : html[0];
  if (root.querySelector('.dnd-creator-import')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'dnd-creator-import';
  button.innerHTML = '<i class="fas fa-file-import"></i> Import DnD-Creator';
  button.addEventListener('click', pickFile);
  const target = root.querySelector('.header-actions') ?? root.querySelector('.directory-header') ?? root;
  target.append(button);
});

globalThis.DnDCreatorImporter = { importData, pickFile };
