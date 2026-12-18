import type { z } from 'zod';
import type {
  ABILITIES, SKILLS, PackSchema, SpeciesSchema, ClassSchema, SubclassSchema, BackgroundSchema,
  FeatSchema, SpellSchema, ItemSchema, CharacterSchema, StorySchema,
} from './schema';

export type Ability = (typeof ABILITIES)[number];
export type Skill = (typeof SKILLS)[number];
export type Edition = '2014' | '2024';
export type PackCategory = 'core' | 'expanded' | 'legacy' | 'thirdparty' | 'homebrew';
export type Pack = z.infer<typeof PackSchema>;
export type Species = z.infer<typeof SpeciesSchema>;
export type ClassDef = z.infer<typeof ClassSchema>;
export type Subclass = z.infer<typeof SubclassSchema>;
export type Background = z.infer<typeof BackgroundSchema>;
export type Feat = z.infer<typeof FeatSchema>;
export type Spell = z.infer<typeof SpellSchema>;
export type Item = z.infer<typeof ItemSchema>;
export type Character = z.infer<typeof CharacterSchema>;
export type Story = z.infer<typeof StorySchema>;
export type Scores = Record<Ability, number>;

export type EntityKind = 'species' | 'classes' | 'subclasses' | 'backgrounds' | 'feats' | 'spells' | 'items';
export type EntityOf<K extends EntityKind> = Pack[K][number];
