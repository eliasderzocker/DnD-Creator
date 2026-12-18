import type { Story } from '../../model/types';

export interface GuideSection { key: keyof Story; intro: string; questions: string[]; placeholder: string; ideas: string[] }

export const STORY_GUIDE: GuideSection[] = [
  {
    key: 'origin', intro: 'Wo kommt dein Charakter her – geografisch und sozial?',
    questions: ['Wo bist du aufgewachsen und wie hat dieser Ort dich geprägt?', 'Wie hat deine Umgebung auf deine Spezies/Herkunft reagiert?', 'Welchen Geruch, welches Geräusch verbindest du mit Zuhause?'],
    placeholder: 'z. B. Hafenstadt, Sohn einer Schmugglerin, immer nach Teer und Salz gerochen…',
    ideas: ['ein Bergkloster, das von der Welt vergessen wurde', 'eine Wanderzirkus-Familie', 'die Elendsviertel unter einer prächtigen Magierstadt', 'ein Grenzdorf, das zweimal den Herrscher wechselte', 'ein Leuchtturm auf einer einsamen Klippe'],
  },
  {
    key: 'family', intro: 'Wer waren (oder sind) die wichtigsten Menschen in deinem Leben?',
    questions: ['Leben deine Eltern/Geschwister noch? Wie ist euer Verhältnis?', 'Wer war dein Vorbild – und wer dein erster Feind?', 'Wem schuldest du etwas, und wer schuldet dir etwas?'],
    placeholder: 'z. B. ältere Schwester bei der Stadtwache, Vater verschollen…',
    ideas: ['ein Zwilling, der den „richtigen“ Weg gegangen ist', 'eine Mentorin, die dich verraten hat', 'ein Ziehvater, der nie über seine Vergangenheit spricht', 'eine Grossmutter, die Prophezeiungen murmelt'],
  },
  {
    key: 'turningPoint', intro: 'Welches Ereignis hat dich zum Abenteurer gemacht?',
    questions: ['Was ist passiert, dass du dein altes Leben verlassen hast?', 'War es eine Entscheidung – oder wurdest du gezwungen?', 'Was würdest du heute anders machen?'],
    placeholder: 'z. B. Das Dorf brannte, und ich war nicht da…',
    ideas: ['du hast etwas gesehen, das du nicht sehen solltest', 'ein Versprechen an einen Sterbenden', 'eine Schuld, die nur mit Gold beglichen werden kann', 'eine Vision, die immer wiederkehrt'],
  },
  {
    key: 'ideals', intro: 'Woran glaubst du – was ist dir wichtiger als dein eigener Vorteil?',
    questions: ['Wofür würdest du dein Leben riskieren?', 'Welche Regel würdest du niemals brechen – und unter welchen Umständen doch?'],
    placeholder: 'z. B. Freiheit: Niemand sollte in Ketten leben.',
    ideas: ['Wissen gehört allen', 'Familie zuerst – auch wenn sie im Unrecht ist', 'Ehre ist das Einzige, was man nicht stehlen kann', 'Jeder verdient eine zweite Chance'],
  },
  {
    key: 'bonds', intro: 'Was oder wen musst du beschützen, finden oder rächen?',
    questions: ['Welche Person, welcher Ort oder Gegenstand bedeutet dir alles?', 'Was würde passieren, wenn du es verlierst?'],
    placeholder: 'z. B. das Medaillon meiner Mutter, die Bibliothek von Kandar…',
    ideas: ['ein Schuldschein mit dem Siegel eines Adelshauses', 'ein Haustier, das mehr versteht als es sollte', 'eine Schwester, die einer Sekte beigetreten ist', 'ein Schwur gegenüber einem Gott, an den du nicht mehr glaubst'],
  },
  {
    key: 'flaws', intro: 'Ein guter Makel macht das Spiel spannender – er sollte dir am Tisch Probleme bereiten.',
    questions: ['Was ist deine grösste Schwäche, die andere ausnutzen könnten?', 'In welcher Situation verlierst du die Beherrschung?', 'Was ist dir peinlich?'],
    placeholder: 'z. B. Ich kann keiner Wette widerstehen.',
    ideas: ['du lügst reflexartig, auch wenn die Wahrheit besser wäre', 'du vertraust Autoritäten blind', 'du hältst dich für klüger als alle anderen', 'Gold macht dich nervös und gierig'],
  },
  {
    key: 'secret', intro: 'Was weiss niemand (oder fast niemand) über dich?',
    questions: ['Was würde passieren, wenn es herauskäme?', 'Weiss der Spielleiter davon? (Sprich es mit ihm ab!)'],
    placeholder: 'z. B. Ich bin gar nicht der Erbe – mein Bruder ist es.',
    ideas: ['du wirst steckbrieflich unter anderem Namen gesucht', 'deine Magie stammt von einem Pakt, den du bereust', 'du warst einmal Teil der Gruppe, die du jetzt bekämpfst', 'du hast jemanden auf dem Gewissen'],
  },
  {
    key: 'goals', intro: 'Was willst du erreichen – kurz- und langfristig?',
    questions: ['Was willst du in den nächsten Sitzungen erreichen?', 'Wo siehst du dich am Ende der Kampagne?', 'Was ist ein Ziel, das du dir nicht eingestehst?'],
    placeholder: 'z. B. kurz: genug Gold für die Schulden. lang: einen eigenen Orden gründen.',
    ideas: ['den Namen deiner Familie reinwaschen', 'das letzte Exemplar eines verlorenen Buches finden', 'beweisen, dass du mehr bist als dein Ruf', 'einen Ort finden, an dem du bleiben kannst'],
  },
  {
    key: 'fears', intro: 'Was fürchtest du – körperlich, emotional, existenziell?',
    questions: ['Wovor hast du als Kind Angst gehabt – und heute?', 'Wie reagierst du, wenn du Angst hast?'],
    placeholder: 'z. B. tiefes Wasser; vergessen zu werden.',
    ideas: ['wie dein Vater zu werden', 'Stille und Dunkelheit', 'dass deine Magie dich verändert', 'allein zu sterben'],
  },
  {
    key: 'voiceNotes', intro: 'Wie spielst du den Charakter am Tisch?',
    questions: ['Wie spricht dein Charakter (Tempo, Wortwahl, Akzent, Lieblingsspruch)?', 'Welche Geste oder Gewohnheit hat er?', 'Wie reagiert er auf Lob, auf Spott, auf Gefahr?'],
    placeholder: 'z. B. spricht leise, zitiert ständig Sprichwörter seiner Oma, dreht eine Münze zwischen den Fingern.',
    ideas: ['beginnt jeden Satz mit „Nun ja…“', 'summt bei Nervosität', 'nennt alle „Freund“ – besonders Feinde', 'zählt Dinge, wenn er gestresst ist'],
  },
  {
    key: 'appearance', intro: 'Wie sieht dein Charakter aus, was fällt sofort auf?',
    questions: ['Was bemerkt jemand als Erstes an dir?', 'Welche Narbe/welches Detail hat eine Geschichte?'],
    placeholder: 'z. B. viel zu grosser Mantel, eine silberne Strähne, Brandnarbe an der linken Hand.',
    ideas: ['ein auffälliges Tattoo, dessen Bedeutung du nicht kennst', 'Kleidung, die zu fein für deinen Stand ist', 'Augen in zwei verschiedenen Farben', 'immer Tintenflecken an den Fingern'],
  },
  {
    key: 'freeText', intro: 'Optional: Erzähle die Geschichte in eigenen Worten.',
    questions: ['Fasse alles in einigen Absätzen zusammen, wie es ein Barde erzählen würde.'],
    placeholder: '',
    ideas: ['beginne mit „Man erzählt sich…“', 'erzähle aus Sicht eines Rivalen', 'schreibe einen Tagebucheintrag am Vorabend des ersten Abenteuers'],
  },
];

export function randomIdea(key: keyof Story, rng: () => number = Math.random): string {
  const ideas = STORY_GUIDE.find((g) => g.key === key)?.ideas ?? [];
  return ideas[Math.floor(rng() * ideas.length)] ?? '';
}
