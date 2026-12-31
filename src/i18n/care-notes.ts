import type { RearingStage } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';

import type { AppLocale } from './locale';

/** What a keeper would tell you about this animal: first as a hatchling, then from the middle stage on. */
const CARE_NOTES: Record<SpeciesId, Record<AppLocale, readonly [young: string, older: string]>> = {
  silkie_chicken: {
    de: [
      'Friert leicht und sucht die Wärme. Leg die Hand auf, bis es sich aufplustert.',
      'Schläft gern erhöht und friert bei Nässe, weil Seidenfedern kein Wasser abweisen.',
    ],
    en: [
      'Gets cold easily and seeks warmth. Rest a hand on it until it fluffs up.',
      'Likes a low perch and gets cold when wet, because silkie feathers do not repel water.',
    ],
    es: [
      'Se enfría pronto y busca calor. Pon la mano encima hasta que se ahueque.',
      'Le gusta un posadero bajo y se enfría si se moja: sus plumas no repelen el agua.',
    ],
  },
  japanese_quail: {
    de: [
      'Ist kaum größer als eine Hummel und kühlt ohne Wärme in Minuten aus.',
      'Braucht Verstecke am Boden. Bei Schreck fliegt sie senkrecht hoch.',
    ],
    en: [
      'Barely bigger than a bumblebee and cools down within minutes without heat.',
      'Needs cover on the ground. When startled it shoots straight up.',
    ],
    es: [
      'Apenas mayor que un abejorro: sin calor se enfría en minutos.',
      'Necesita escondites en el suelo. Si se asusta, sale volando en vertical.',
    ],
  },
  peregrine_falcon: {
    de: [
      'Wird mit einer Falkenhandpuppe gefüttert, damit er sich nicht auf Menschen prägt.',
      'Muss täglich fliegen und jagen üben. Die Flügel brauchen mehr Zeit als der Körper.',
    ],
    en: [
      'Fed with a falcon hand puppet so it does not imprint on people.',
      'Has to practise flying and hunting every day. Skill takes longer than growing.',
    ],
    es: [
      'Se alimenta con una marioneta de halcón para que no se apegue a las personas.',
      'Debe practicar vuelo y caza a diario: la destreza tarda más que el crecimiento.',
    ],
  },
  barn_owl: {
    de: [
      'Kann seine Wärme erst mit dichtem Flaum halten, nach etwa zwei Wochen.',
      'Ist nachts wach. Tagsüber braucht sie einen dunklen, ruhigen Platz.',
    ],
    en: [
      'Can only keep itself warm once its down is thick, after about two weeks.',
      'Awake at night. By day it needs a dark, quiet place.',
    ],
    es: [
      'Solo mantiene su calor cuando el plumón es denso, a las dos semanas.',
      'Activa de noche. De día necesita un lugar oscuro y tranquilo.',
    ],
  },
  snowy_owl: {
    de: [
      'Verlässt das Bodennest schon mit drei Wochen zu Fuß, lange vor dem ersten Flug.',
      'Verträgt Kälte besser als Hitze. Im Sommer sind Schatten und Wasser wichtig.',
    ],
    en: [
      'Leaves the ground nest on foot at about three weeks, long before it can fly.',
      'Copes better with cold than heat. Shade and water matter in summer.',
    ],
    es: [
      'Deja el nido a pie a las tres semanas, mucho antes de volar.',
      'Tolera mejor el frío que el calor. En verano necesita sombra y agua.',
    ],
  },
  mandarin_duck: {
    de: [
      'Springt in der Natur am zweiten Tag aus der Baumhöhle. Klettern kann es sehr gut.',
      'Ruht gern auf Ästen über dem Wasser und bleibt scheuer als andere Enten.',
    ],
    en: [
      'In the wild it jumps from its tree hole on day two. It climbs very well.',
      'Likes to rest on branches above water and stays shyer than other ducks.',
    ],
    es: [
      'En la naturaleza salta del hueco del árbol al segundo día. Trepa muy bien.',
      'Le gusta descansar en ramas sobre el agua y es más tímida que otros patos.',
    ],
  },
  mallard: {
    de: [
      'Darf nur kurz schwimmen und muss danach ins Warme. Das Fett fürs Gefieder fehlt noch.',
      'Gründelt am liebsten im flachen Wasser. Brot macht sie krank.',
    ],
    en: [
      'May swim only briefly and must warm up afterwards. Its feathers are not oiled yet.',
      'Loves dabbling in shallow water. Bread makes it ill.',
    ],
    es: [
      'Solo puede nadar un rato y luego calentarse: su plumaje aún no tiene grasa.',
      'Le encanta buscar comida en aguas poco profundas. El pan la enferma.',
    ],
  },
  american_robin: {
    de: [
      'Wird tagsüber fast ununterbrochen gefüttert. Ein Besuch steht hier für viele Schnäbel voll.',
      'Lernt am Boden, Würmer zu hören, bevor sie sicher fliegt.',
    ],
    en: [
      'Fed almost non-stop during the day. One visit here stands for many beakfuls.',
      'Learns to listen for worms on the ground before it flies well.',
    ],
    es: [
      'De día come casi sin parar. Una visita equivale a muchos picotazos.',
      'Aprende a oír lombrices en el suelo antes de volar bien.',
    ],
  },
  emperor_penguin: {
    de: [
      'Sitzt in der Bruttasche auf den Füßen. Auf dem Eis würde es schnell auskühlen.',
      'Wärmt sich in der Gruppe. Ins Wasser darf es erst, wenn der Flaum weg ist.',
    ],
    en: [
      'Sits on warm feet in the brood pouch. On bare ice it would soon freeze.',
      'Keeps warm in the group. It may swim only once the down is gone.',
    ],
    es: [
      'Va sobre los pies, en la bolsa incubadora. En el hielo se helaría pronto.',
      'Se calienta en grupo. Solo puede nadar cuando pierde el plumón.',
    ],
  },
  common_ostrich: {
    de: [
      'Muss sich täglich viel bewegen, sonst wachsen die Beine schief.',
      'Schluckt kleine Steine, um Gras zu zermahlen, und rennt gern lange Strecken.',
    ],
    en: [
      'Needs plenty of running every day, or its legs grow crooked.',
      'Swallows small stones to grind grass and loves long runs.',
    ],
    es: [
      'Debe correr mucho cada día o sus patas crecerán torcidas.',
      'Traga piedrecitas para moler la hierba y le gusta correr lejos.',
    ],
  },
  emu: {
    de: [
      'Läuft dem Vater hinterher. Allein wird es schnell unruhig.',
      'Badet und schwimmt mit Begeisterung und ist neugierig auf alles, was glänzt.',
    ],
    en: [
      'Follows its father everywhere. Alone it soon gets restless.',
      'Bathes and swims with delight and is curious about anything shiny.',
    ],
    es: [
      'Sigue a su padre a todas partes. Solo se inquieta enseguida.',
      'Se baña y nada con entusiasmo y curiosea todo lo que brilla.',
    ],
  },
  leopard_gecko: {
    de: [
      'Frisst erst nach der ersten Häutung und isst die alte Haut meist auf.',
      'Speichert Fett im Schwanz. Ein dicker Schwanz ist gut, ein dicker Bauch nicht.',
    ],
    en: [
      'Eats only after its first shed and usually swallows the old skin.',
      'Stores fat in its tail. A thick tail is good, a thick belly is not.',
    ],
    es: [
      'Come solo tras su primera muda y suele tragarse la piel vieja.',
      'Guarda grasa en la cola. Una cola gruesa es buena; una barriga gruesa, no.',
    ],
  },
  bearded_dragon: {
    de: [
      'Braucht einen heißen Sonnenplatz und UVB-Licht, damit die Knochen fest werden.',
      'Frisst jetzt vor allem Grünes. Zu viele Insekten machen sie dick.',
    ],
    en: [
      'Needs a hot basking spot and UVB light to build strong bones.',
      'Now eats mostly greens. Too many insects make it fat.',
    ],
    es: [
      'Necesita un lugar muy cálido y luz UVB para tener huesos fuertes.',
      'Ahora come sobre todo verde. Demasiados insectos la engordan.',
    ],
  },
  veiled_chameleon: {
    de: [
      'Trinkt nur Tropfen von Blättern. Eine Wasserschale erkennt es nicht.',
      'Lebt allein und mag kein Anfassen. Dunkle Farben zeigen Stress.',
    ],
    en: [
      'Drinks only drops from leaves. It does not recognise a water bowl.',
      'Lives alone and dislikes being touched. Dark colours show stress.',
    ],
    es: [
      'Solo bebe gotas de las hojas. No reconoce un bebedero.',
      'Vive solo y no le gusta que lo toquen. Los colores oscuros indican estrés.',
    ],
  },
  ball_python: {
    de: [
      'Frisst erst nach der ersten Häutung, etwa zwei Wochen nach dem Schlupf.',
      'Legt manchmal wochenlange Fastenpausen ein. Nach dem Fressen braucht er zwei Tage Ruhe.',
    ],
    en: [
      'Eats only after its first shed, about two weeks after hatching.',
      'Sometimes fasts for weeks. After a meal it needs two days of rest.',
    ],
    es: [
      'Come solo tras su primera muda, unas dos semanas después de nacer.',
      'A veces ayuna semanas. Tras comer necesita dos días de calma.',
    ],
  },
  corn_snake: {
    de: [
      'Ist so dünn wie ein Bleistift und findet jede Lücke. Enge Verstecke beruhigen sie.',
      'Klettert gern und erkundet abends ihr Gehege. Nach dem Fressen nicht hochnehmen.',
    ],
    en: [
      'Thin as a pencil and finds every gap. Tight hides calm it.',
      'Likes to climb and explores in the evening. Do not lift it after a meal.',
    ],
    es: [
      'Fina como un lápiz, encuentra cualquier hueco. Los escondites estrechos la calman.',
      'Le gusta trepar y explora al anochecer. No la levantes después de comer.',
    ],
  },
  green_sea_turtle: {
    de: [
      'Zehrt die ersten Tage vom Dotter und schwimmt trotzdem schon ohne Pause.',
      'Frisst mit dem Alter immer mehr Pflanzen. Sauberes Salzwasser schützt den Panzer.',
    ],
    en: [
      'Lives on yolk for the first days, yet already swims without a break.',
      'Eats more and more plants with age. Clean salt water protects its shell.',
    ],
    es: [
      'Vive del vitelo los primeros días, pero ya nada sin descanso.',
      'Con la edad come cada vez más plantas. El agua salada limpia protege su caparazón.',
    ],
  },
  painted_turtle: {
    de: [
      'Braucht flaches Wasser und einen trockenen, warmen Platz unter UVB-Licht.',
      'Sonnt sich stundenlang. Zu viel Futter lässt den Panzer uneben wachsen.',
    ],
    en: [
      'Needs shallow water and a dry, warm spot under UVB light.',
      'Basks for hours. Too much food makes its shell grow uneven.',
    ],
    es: [
      'Necesita agua poco profunda y un lugar seco y cálido con luz UVB.',
      'Toma el sol durante horas. Demasiada comida deforma su caparazón.',
    ],
  },
  saltwater_crocodile: {
    de: [
      'Mag es um 32 Grad warm und braucht Deckung. Stress ist gefährlicher als Hunger.',
      'Wird nur noch aus sicherem Abstand versorgt. Es duldet keine Artgenossen in seiner Nähe.',
    ],
    en: [
      'Likes about 32 degrees Celsius and needs cover. Stress is more dangerous than hunger.',
      'Now cared for only from a safe distance. It tolerates no others nearby.',
    ],
    es: [
      'Prefiere unos 32 grados y necesita refugio. El estrés es más peligroso que el hambre.',
      'Ahora se cuida solo a distancia segura. No tolera a otros cerca.',
    ],
  },
  platypus: {
    de: [
      'Liegt blind im dunklen Bau und trinkt Milch, die aus der Haut der Mutter tritt.',
      'Taucht mit geschlossenen Augen und findet Beute mit dem Schnabel. Braucht täglich sehr viel Futter.',
    ],
    en: [
      'Lies blind in the dark burrow and drinks milk that seeps from its mother’s skin.',
      'Dives with closed eyes and finds prey with its bill. Needs a great deal of food daily.',
    ],
    es: [
      'Está ciego en la madriguera y bebe leche que brota de la piel de su madre.',
      'Bucea con los ojos cerrados y halla presas con el pico. Necesita mucha comida al día.',
    ],
  },
};

export function careNote(speciesId: SpeciesId, stage: RearingStage, locale: AppLocale): string {
  return CARE_NOTES[speciesId][locale][stage === 'juvenile' ? 0 : 1];
}
