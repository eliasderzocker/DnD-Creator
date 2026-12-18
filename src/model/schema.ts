import { z } from 'zod';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const SKILLS = [
  'acrobatics', 'animal-handling', 'arcana', 'athletics', 'deception', 'history',
  'insight', 'intimidation', 'investigation', 'medicine', 'nature', 'perception',
  'performance', 'persuasion', 'religion', 'sleight-of-hand', 'stealth', 'survival',
] as const;

export const AbilitySchema = z.enum(ABILITIES);
export const SkillSchema = z.enum(SKILLS);
export const EditionSchema = z.enum(['2014', '2024']);
export const CategorySchema = z.enum(['core', 'expanded', 'legacy', 'thirdparty', 'homebrew']);

const base = {
  id: z.string().min(1),
  name: z.string().min(1),
  packId: z.string().min(1),
  description: z.string().default(''),
};

const Feature = z.object({ name: z.string(), description: z.string().default('') });
const LevelFeature = Feature.extend({ level: z.number().int().min(1).max(20) });

export const SpeciesSchema = z.object({
  ...base,
  size: z.string().default('Medium'),
  speed: z.number().default(30),
  darkvision: z.number().optional(),
  abilityBonuses: z.partialRecord(AbilitySchema, z.number()).default({}),
  traits: z.array(Feature).default([]),
});

export const ClassSchema = z.object({
  ...base,
  hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
  primaryAbility: z.array(AbilitySchema).default([]),
  savingThrows: z.array(AbilitySchema),
  skillChoices: z.object({ count: z.number().int().min(0), from: z.array(SkillSchema) }),
  armorProficiencies: z.array(z.string()).default([]),
  weaponProficiencies: z.array(z.string()).default([]),
  startingEquipment: z.string().default(''),
  spellcasting: z
    .object({
      ability: AbilitySchema,
      progression: z.enum(['full', 'half', 'third', 'pact']),
      preparation: z.enum(['known', 'prepared']),
      cantripsKnown: z.array(z.number()).optional(), // index = level-1
      spellsKnown: z.array(z.number()).optional(),
    })
    .optional(),
  features: z.array(LevelFeature).default([]),
  subclassLevel: z.number().int().min(1).max(20).default(3),
});

export const SubclassSchema = z.object({
  ...base,
  classId: z.string(),
  features: z.array(LevelFeature).default([]),
});

export const BackgroundSchema = z.object({
  ...base,
  skillProficiencies: z.array(SkillSchema).default([]),
  toolProficiencies: z.array(z.string()).default([]),
  abilityOptions: z.array(AbilitySchema).default([]), // 2024 rules
  featName: z.string().optional(), // 2024 origin feat
  feature: Feature.optional(),
});

export const FeatSchema = z.object({
  ...base,
  prerequisite: z.string().optional(),
  category: z.string().optional(),
});

export const SpellSchema = z.object({
  ...base,
  level: z.number().int().min(0).max(9),
  school: z.string().default(''),
  castingTime: z.string().default(''),
  range: z.string().default(''),
  components: z.string().default(''),
  duration: z.string().default(''),
  concentration: z.boolean().default(false),
  ritual: z.boolean().default(false),
  classes: z.array(z.string()).default([]), // lower-case class names
  higherLevels: z.string().optional(),
});

export const ItemSchema = z.object({
  ...base,
  type: z.enum(['weapon', 'armor', 'shield', 'gear', 'tool', 'consumable', 'other']),
  cost: z.string().optional(),
  weight: z.number().optional(),
  armor: z
    .object({
      base: z.number(),
      dexCap: z.number().nullable(),
      category: z.enum(['light', 'medium', 'heavy']),
    })
    .optional(),
  weapon: z
    .object({
      damage: z.string(),
      damageType: z.string(),
      properties: z.array(z.string()).default([]),
      category: z.enum(['simple', 'martial']),
      ranged: z.boolean().default(false),
    })
    .optional(),
});

export const PackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  edition: EditionSchema,
  category: CategorySchema,
  license: z.string(),
  attribution: z.string(),
  url: z.string().optional(),
  species: z.array(SpeciesSchema).default([]),
  classes: z.array(ClassSchema).default([]),
  subclasses: z.array(SubclassSchema).default([]),
  backgrounds: z.array(BackgroundSchema).default([]),
  feats: z.array(FeatSchema).default([]),
  spells: z.array(SpellSchema).default([]),
  items: z.array(ItemSchema).default([]),
});

export function parsePack(json: unknown) {
  return PackSchema.parse(json);
}

const scores = z.object({
  str: z.number(), dex: z.number(), con: z.number(),
  int: z.number(), wis: z.number(), cha: z.number(),
});

export const StorySchema = z.object({
  origin: z.string().default(''),
  family: z.string().default(''),
  turningPoint: z.string().default(''),
  bonds: z.string().default(''),
  ideals: z.string().default(''),
  flaws: z.string().default(''),
  secret: z.string().default(''),
  goals: z.string().default(''),
  fears: z.string().default(''),
  voiceNotes: z.string().default(''),
  freeText: z.string().default(''),
  appearance: z.string().default(''),
});

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  edition: EditionSchema,
  alignment: z.string().default(''),
  speciesId: z.string().optional(),
  classes: z
    .array(z.object({ classId: z.string(), subclassId: z.string().optional(), level: z.number().int().min(1).max(20) }))
    .default([]),
  backgroundId: z.string().optional(),
  abilityMethod: z.enum(['pointbuy', 'standard', 'roll', 'manual']).default('pointbuy'),
  baseScores: scores,
  bonuses: scores,
  skillProficiencies: z.array(SkillSchema).default([]),
  featIds: z.array(z.string()).default([]),
  spellIds: z.array(z.string()).default([]),
  inventory: z.array(z.object({ itemId: z.string(), qty: z.number(), equipped: z.boolean() })).default([]),
  story: StorySchema.default(StorySchema.parse({})),
  notes: z.string().default(''),
  createdAt: z.number(),
});
