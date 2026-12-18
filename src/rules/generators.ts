const pick = <T,>(a: T[], rng: () => number) => a[Math.floor(rng() * a.length) % a.length];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const SYLLABLES: Record<string, [string[], string[], string[]]> = {
  dwarf: [['thor', 'brom', 'dur', 'gim', 'kil', 'bal', 'hel', 'ris', 'mag', 'thra'], ['in', 'ar', 'um', 'ok', 'ra', 'ga', ''], ['dal', 'grim', 'nar', 'li', 'rak', 'din', 'wyn']],
  elf: [['ael', 'syl', 'thal', 'cael', 'lia', 'ery', 'fae', 'ilm', 'nae', 'vae'], ['an', 'ri', 'le', 'the', 'va', 'lo', ''], ['dor', 'wen', 'riel', 'thas', 'lith', 'mir', 'ion']],
  orc: [['gor', 'thrak', 'mug', 'ur', 'grak', 'zug', 'bol', 'krag'], ['a', 'u', 'o', ''], ['gash', 'nak', 'tuk', 'rok', 'mash', 'dush']],
  default: [['al', 'bel', 'cor', 'dar', 'el', 'fen', 'gar', 'hal', 'is', 'jor', 'ka', 'lor', 'mer', 'nor', 'os', 'per', 'ran', 'sel', 'tam', 'vil'], ['a', 'e', 'i', 'o', 'an', 'en', 'ar', ''], ['dric', 'win', 'mar', 'ia', 'eth', 'ric', 'ane', 'os', 'yn', 'is']],
};

export function generateName(species = '', rng: () => number = Math.random): string {
  const s = species.toLowerCase();
  const key = s.includes('dwarf') ? 'dwarf' : s.includes('elf') ? 'elf' : s.includes('orc') ? 'orc' : 'default';
  const [a, b, c] = SYLLABLES[key];
  const first = cap(pick(a, rng) + pick(b, rng) + pick(c, rng));
  const sur = cap(pick(SYLLABLES.default[0], rng) + pick(['wald', 'stein', 'feuer', 'horn', 'licht', 'bach', 'eisen', 'dorn'], rng));
  return `${first} ${sur}`;
}

const ADJ = ['abgehalfterter', 'idealistischer', 'zynischer', 'übervorsichtiger', 'charmanter', 'naiver', 'besessener', 'gutmütiger', 'verbitterter', 'neugieriger'];
const ROLE = ['Gelehrter', 'Söldner', 'Priester', 'Dieb', 'Adelsspross', 'Jäger', 'Schmied', 'Seefahrer', 'Strassenmusiker', 'Ex-Soldat'];
const TWIST = ['der ein gestohlenes Erbstück zurückbringen will', 'der von einer Stimme im Traum geleitet wird', 'der eine alte Schuld begleichen muss', 'der heimlich für eine Diebesgilde spioniert', 'der seinen eigenen Tod vorhergesehen hat', 'der beweisen will, dass seine Familie unschuldig ist', 'der vor einer arrangierten Ehe geflohen ist', 'der jedes Gespräch in ein Notizbuch schreibt'];

export function generateConcept(rng: () => number = Math.random): string {
  return `Ein ${pick(ADJ, rng)} ${pick(ROLE, rng)}, ${pick(TWIST, rng)}.`;
}
