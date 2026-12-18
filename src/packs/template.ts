/** Example pack users can download, fill in and import. */
export const TEMPLATE_PACK = {
  id: 'mein-homebrew',
  name: 'Mein Homebrew',
  edition: '2014',
  category: 'homebrew',
  license: 'Privat',
  attribution: 'Erstellt von mir',
  species: [
    { id: 'hb-sternkind', name: 'Sternkind', packId: 'mein-homebrew', description: 'Nachfahren gefallener Sterne.', size: 'Medium', speed: 30, darkvision: 60, abilityBonuses: { wis: 2, cha: 1 }, traits: [{ name: 'Sternenlicht', description: 'Du kannst einmal pro langer Rast das Licht-Cantrip wirken.' }] },
  ],
  subclasses: [
    { id: 'hb-sternenklinge', name: 'Sternenklinge', packId: 'mein-homebrew', classId: 'srd_fighter', description: 'Ein Kämpfer, der Sternenlicht kanalisiert.', features: [{ level: 3, name: 'Leuchtende Klinge', description: '…' }] },
  ],
  backgrounds: [
    { id: 'hb-sternwarte', name: 'Sternwarten-Gehilfe', packId: 'mein-homebrew', description: '…', skillProficiencies: ['arcana', 'nature'], toolProficiencies: ["Navigator's Tools"] },
  ],
  feats: [{ id: 'hb-feat', name: 'Sternenblick', packId: 'mein-homebrew', description: '…', prerequisite: 'Wisdom 13' }],
  spells: [
    { id: 'hb-sternschnuppe', name: 'Sternschnuppe', packId: 'mein-homebrew', level: 1, school: 'Evocation', castingTime: '1 action', range: '60 feet', components: 'V, S', duration: 'Instantaneous', concentration: false, ritual: false, classes: ['wizard', 'sorcerer'], description: '…' },
  ],
  items: [{ id: 'hb-sternstab', name: 'Sternenstab', packId: 'mein-homebrew', type: 'weapon', description: '…', weapon: { damage: '1d6', damageType: 'Radiant', properties: ['Versatile (1d8)'], category: 'simple', ranged: false } }],
  classes: [],
};
