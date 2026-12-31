import type { MomentId } from '@/domain/rearing/moments';

import type { AppLocale } from './locale';

export interface MomentCopy {
  /** Button. */
  label: string;
  /** What to do, shown while it is running. */
  prompt: string;
  /** What the animal did. */
  done: string;
}

type Row = readonly [label: string, prompt: string, done: string];

const COPY: Record<MomentId, Record<AppLocale, Row>> = {
  warm_up: {
    en: ['Warm Up', '{{name}} is cold. Rest your finger on the animal until it is warm.', '{{name}} has stopped shivering, closes its eyes and is cosy and warm.'],
    de: ['Wärmen', '{{name}} friert. Leg deinen Finger auf das Tier, bis es warm ist.', '{{name}} zittert nicht mehr, macht die Augen zu und hat es schön warm.'],
    es: ['Dar calor', '{{name}} tiene frío. Pon el dedo sobre el animal hasta que entre en calor.', '{{name}} ya no tiembla, cierra los ojos y está calentito.'],
  },
  warm_hand: {
    en: ['Warm Up', '{{name}} is shivering. Rest your finger on the chick until it is warm.', '{{name}} fluffs up, closes its eyes and is cosy and warm.'],
    de: ['Wärmen', '{{name}} friert. Leg deinen Finger auf das Küken, bis es warm ist.', '{{name}} plustert sich auf, macht die Augen zu und hat es schön warm.'],
    es: ['Dar calor', '{{name}} tiembla de frío. Pon el dedo sobre el pollito hasta que entre en calor.', '{{name}} se ahueca, cierra los ojos y está calentito.'],
  },
  low_perch: {
    en: ['Evening Perch', 'Dusk is falling. Lead {{name}} to the low perch.', '{{name}} settles down on the perch for the night.'],
    de: ['Auf die Stange', 'Es dämmert. Führ {{name}} zur niedrigen Stange.', '{{name}} macht es sich auf der Stange für die Nacht bequem.'],
    es: ['Al posadero', 'Anochece. Lleva a {{name}} al posadero bajo.', '{{name}} se acomoda en el posadero para dormir.'],
  },
  ground_cover: {
    en: ['Dash for Cover', 'Lead {{name}} from one tuft of grass to the next.', '{{name}} ducks into the grass and is almost invisible.'],
    de: ['In Deckung', 'Führ {{name}} von einem Grasbüschel zum nächsten.', '{{name}} duckt sich ins Gras und ist kaum noch zu sehen.'],
    es: ['A cubierto', 'Guía a {{name}} de una mata de hierba a otra.', '{{name}} se agacha en la hierba y casi no se ve.'],
  },
  hidden_watch: {
    en: ['Watch Unseen', 'Stay hidden and keep still, so {{name}} does not take you for a parent.', '{{name}} stretches its wings and never saw you.'],
    de: ['Heimlich zusehen', 'Bleib versteckt und ganz still, damit {{name}} dich nicht für die Eltern hält.', '{{name}} streckt die Flügel und hat dich nicht gesehen.'],
    es: ['Mirar sin ser visto', 'Quédate oculto y quieto para que {{name}} no te tome por sus padres.', '{{name}} estira las alas y no te ha visto.'],
  },
  lure_flight: {
    en: ['Fly to the Lure', 'Swing the lure from side to side. {{name}} gives chase.', '{{name}} catches the lure in mid-air.'],
    de: ['Federspiel', 'Schwing das Federspiel hin und her. {{name}} jagt hinterher.', '{{name}} fängt das Federspiel im Flug.'],
    es: ['Vuelo al señuelo', 'Mueve el señuelo de lado a lado. {{name}} lo persigue.', '{{name}} atrapa el señuelo en pleno vuelo.'],
  },
  dark_rest: {
    en: ['Rest in the Dark', 'It is daytime, and owls sleep. Keep still and leave it dark.', '{{name}} slept right through.'],
    de: ['Im Dunkeln ruhen', 'Es ist Tag, und Eulen schlafen. Bleib still und lass es dunkel.', '{{name}} hat einfach weitergeschlafen.'],
    es: ['Descanso a oscuras', 'Es de día y las lechuzas duermen. Quédate quieto y no enciendas la luz.', '{{name}} ha seguido durmiendo.'],
  },
  night_listening: {
    en: ['Listen at Night', 'Tap as soon as something rustles in the grass.', '{{name}} turned its face to every sound.'],
    de: ['Nachts lauschen', 'Tipp, sobald es im Gras raschelt.', '{{name}} hat das Gesicht zu jedem Geräusch gedreht.'],
    es: ['Escuchar de noche', 'Toca en cuanto algo se mueva en la hierba.', '{{name}} ha girado la cara hacia cada sonido.'],
  },
  nest_peace: {
    en: ['Peace at the Nest', 'The nest lies open on the ground. Keep your distance and wait.', '{{name}} dozes on, undisturbed.'],
    de: ['Ruhe am Nest', 'Das Nest liegt offen am Boden. Halte Abstand und warte.', '{{name}} döst ungestört weiter.'],
    es: ['Calma en el nido', 'El nido está al descubierto en el suelo. Guarda distancia y espera.', '{{name}} sigue dormitando sin molestias.'],
  },
  first_walk: {
    en: ['First Walk', '{{name}} cannot fly yet but wants to explore. Lead it slowly to cover.', '{{name}} made it on foot and settles in the grass.'],
    de: ['Erster Ausflug', '{{name}} kann noch nicht fliegen, will aber los. Führ das Junge langsam in Deckung.', '{{name}} hat es zu Fuß geschafft und kauert im Gras.'],
    es: ['Primer paseo', '{{name}} aún no vuela, pero quiere explorar. Guíalo despacio hasta un refugio.', '{{name}} ha llegado a pie y se acomoda en la hierba.'],
  },
  cool_shade: {
    en: ['Into the Shade', 'The sun is too warm for thick feathers. Lead {{name}} into the shade.', '{{name}} sits in the shade and cools down.'],
    de: ['In den Schatten', 'Die Sonne ist zu warm fürs dichte Gefieder. Führ {{name}} in den Schatten.', '{{name}} sitzt im Schatten und kühlt ab.'],
    es: ['A la sombra', 'El sol calienta demasiado su denso plumaje. Lleva a {{name}} a la sombra.', '{{name}} se refresca a la sombra.'],
  },
  duckling_warmth: {
    en: ['Warm Up', '{{name}} is still too young to swim and gets cold easily. Rest your finger on the duckling.', '{{name}} tucks in its feet, closes its eyes and is warm.'],
    de: ['Wärmen', '{{name}} ist fürs Schwimmen noch zu klein und friert leicht. Leg deinen Finger auf das Küken.', '{{name}} zieht die Füße ein, macht die Augen zu und hat es warm.'],
    es: ['Dar calor', '{{name}} es muy pequeño para nadar y se enfría pronto. Pon el dedo sobre el patito.', '{{name}} recoge las patas, cierra los ojos y está calentito.'],
  },
  short_swim: {
    en: ['Short Swim', 'A quick dip first. Lead {{name}} to the water, then warm it up.', '{{name}} has had a swim and is dry and warm again.'],
    de: ['Kurz schwimmen', 'Erst ein kurzes Bad. Führ {{name}} ins Wasser und wärm das Küken danach.', '{{name}} war schwimmen und ist wieder trocken und warm.'],
    es: ['Baño corto', 'Primero un chapuzón. Lleva a {{name}} al agua y luego dale calor.', '{{name}} ha nadado y ya está seco y calentito.'],
  },
  branch_rest: {
    en: ['Up on a Branch', 'This duck climbs well. Lead {{name}} to a branch above the water.', '{{name}} rests on the branch, high above the water.'],
    de: ['Auf den Ast', 'Diese Ente klettert gut. Führ {{name}} zu einem Ast über dem Wasser.', '{{name}} ruht auf dem Ast über dem Wasser.'],
    es: ['A la rama', 'Este pato trepa muy bien. Lleva a {{name}} a una rama sobre el agua.', '{{name}} descansa en la rama sobre el agua.'],
  },
  dabbling: {
    en: ['Dabbling', 'Draw your finger through the shallows and scatter water plants.', '{{name}} tips up, tail in the air, and finds every plant.'],
    de: ['Gründeln', 'Zieh mit dem Finger durchs flache Wasser und verteil Wasserpflanzen.', '{{name}} streckt den Schwanz in die Luft und findet jede Pflanze.'],
    es: ['Buscar bajo el agua', 'Pasa el dedo por el agua poco profunda y reparte plantas.', '{{name}} se inclina con la cola al aire y encuentra todas las plantas.'],
  },
  open_beaks: {
    en: ['Open Beaks', 'Tap each time the beak opens.', '{{name}} has had something in every open beakful.'],
    de: ['Schnabel auf', 'Tipp jedes Mal, wenn der Schnabel aufgeht.', '{{name}} hat bei jedem Schnabelaufsperren etwas bekommen.'],
    es: ['Pico abierto', 'Toca cada vez que se abra el pico.', '{{name}} ha recibido algo cada vez que abrió el pico.'],
  },
  worm_watch: {
    en: ['Watch the Worm Hunt', '{{name}} runs, stops and looks for worms. Stand quite still.', '{{name}} pulls a worm out of the grass.'],
    de: ['Bei der Wurmjagd', '{{name}} läuft, hält an und sucht nach Würmern. Steh ganz still.', '{{name}} zieht einen Wurm aus dem Gras.'],
    es: ['A la caza de lombrices', '{{name}} corre, se detiene y busca lombrices. Quédate muy quieto.', '{{name}} saca una lombriz de la hierba.'],
  },
  parent_call: {
    en: ['Answer the Call', 'Penguins know each other by voice. Tap each time {{name}} calls.', '{{name}} recognised the voice among all the others.'],
    de: ['Rufe erwidern', 'Pinguine erkennen sich an der Stimme. Tipp jedes Mal, wenn {{name}} ruft.', '{{name}} hat die Stimme unter allen anderen erkannt.'],
    es: ['Responder a la llamada', 'Los pingüinos se reconocen por la voz. Toca cada vez que {{name}} llame.', '{{name}} ha reconocido la voz entre todas las demás.'],
  },
  daily_run: {
    en: ['Run Together', 'Running keeps the legs straight. Race {{name}} from side to side.', '{{name}} had a proper run and catches its breath.'],
    de: ['Zusammen rennen', 'Laufen hält die Beine gerade. Renn mit {{name}} hin und her.', '{{name}} hat sich ausgetobt und verschnauft.'],
    es: ['Correr juntos', 'Correr mantiene rectas las patas. Corre con {{name}} de un lado a otro.', '{{name}} ha corrido a gusto y recupera el aliento.'],
  },
  follow_father: {
    en: ['Follow Me', 'In the wild it follows its father. Walk ahead, not too fast.', '{{name}} stayed close behind you the whole way.'],
    de: ['Hinterherlaufen', 'In der Natur folgt es dem Vater. Geh voran, aber nicht zu schnell.', '{{name}} ist dir den ganzen Weg dicht gefolgt.'],
    es: ['Sígueme', 'En la naturaleza sigue a su padre. Camina delante, sin prisa.', '{{name}} te ha seguido de cerca todo el camino.'],
  },
  curious_visit: {
    en: ['Let It Come', 'Emus are curious. Stand still and see what happens.', '{{name}} came over all by itself to have a look at you.'],
    de: ['Kommen lassen', 'Emus sind neugierig. Bleib stehen und warte ab.', '{{name}} ist von allein gekommen, um dich anzusehen.'],
    es: ['Deja que venga', 'Los emúes son curiosos. Quédate quieto y espera.', '{{name}} se ha acercado sin ayuda para mirarte.'],
  },
  first_shed: {
    en: ['First Shed', '{{name}} is shedding for the first time. Do not help, just wait.', '{{name}} slipped out of the old skin and ate it.'],
    de: ['Erste Häutung', '{{name}} häutet sich zum ersten Mal. Hilf nicht nach, warte nur.', '{{name}} ist aus der alten Haut geschlüpft und hat sie gefressen.'],
    es: ['Primera muda', '{{name}} muda por primera vez. No ayudes, solo espera.', '{{name}} se ha quitado la piel vieja y se la ha comido.'],
  },
  dusk_hunt: {
    en: ['Hunt at Dusk', 'Move the insect slowly. {{name}} stalks it.', '{{name}} wiggled its tail, pounced and got it.'],
    de: ['Jagd in der Dämmerung', 'Beweg das Insekt langsam. {{name}} pirscht sich an.', '{{name}} hat mit dem Schwanz gezuckt und zugeschnappt.'],
    es: ['Caza al anochecer', 'Mueve el insecto despacio. {{name}} lo acecha.', '{{name}} ha movido la cola, ha saltado y lo ha atrapado.'],
  },
  sun_and_shade: {
    en: ['Sun, Then Shade', 'Lead {{name}} to the hot stone first, then into the shade.', '{{name}} has warmed up and picked a cooler spot.'],
    de: ['Sonne und Schatten', 'Führ {{name}} erst auf den heißen Stein, dann in den Schatten.', '{{name}} hat sich aufgewärmt und ruht jetzt im Kühlen.'],
    es: ['Sol y sombra', 'Lleva a {{name}} a la piedra caliente y luego a la sombra.', '{{name}} ha entrado en calor y descansa al fresco.'],
  },
  leaf_drops: {
    en: ['Drops to Drink', 'Trail drops along the leaf. {{name}} drinks nowhere else.', '{{name}} licked up one drop after another.'],
    de: ['Tropfen trinken', 'Zieh Tropfen am Blatt entlang. {{name}} trinkt nur so.', '{{name}} hat einen Tropfen nach dem anderen aufgeleckt.'],
    es: ['Gotas para beber', 'Deja gotas a lo largo de la hoja. {{name}} solo bebe así.', '{{name}} ha lamido una gota tras otra.'],
  },
  snug_hide: {
    en: ['To the Hide', '{{name}} feels safe where it is tight and dark. Lead it slowly to the hide.', '{{name}} coils up in the hide.'],
    de: ['Ins Versteck', '{{name}} fühlt sich sicher, wo es eng und dunkel ist. Führ das Tier langsam zum Versteck.', '{{name}} rollt sich im Versteck zusammen.'],
    es: ['Al escondite', '{{name}} se siente a salvo en lugares estrechos y oscuros. Guíalo despacio al escondite.', '{{name}} se enrosca en el escondite.'],
  },
  evening_climb: {
    en: ['Evening Climb', 'Evening is for exploring. Show {{name}} the way along the branches.', '{{name}} has explored every branch.'],
    de: ['Abends klettern', 'Abends wird erkundet. Zeig {{name}} den Weg über die Äste.', '{{name}} hat jeden Ast erkundet.'],
    es: ['Trepar de noche', 'Al anochecer toca explorar. Muéstrale a {{name}} el camino por las ramas.', '{{name}} ha explorado todas las ramas.'],
  },
  quiet_digestion: {
    en: ['Leave in Peace', '{{name}} has just eaten. Do not touch, just wait.', '{{name}} lies still and digests.'],
    de: ['In Ruhe lassen', '{{name}} hat gerade gefressen. Nicht anfassen, nur warten.', '{{name}} liegt ruhig da und verdaut.'],
    es: ['Dejar en paz', '{{name}} acaba de comer. No lo toques, solo espera.', '{{name}} reposa y hace la digestión.'],
  },
  bright_water: {
    en: ['Toward the Light', 'Hatchlings head for the brightest horizon. Tap the sun and {{name}} sets off.', '{{name}} paddles off toward the light.'],
    de: ['Zum Licht', 'Junge Meeresschildkröten laufen zum hellsten Horizont. Tipp auf die Sonne, und {{name}} macht sich auf den Weg.', '{{name}} paddelt dem Licht entgegen.'],
    es: ['Hacia la luz', 'Las crías van hacia el horizonte más brillante. Toca el sol y {{name}} se pondrá en camino.', '{{name}} nada hacia la luz.'],
  },
  seagrass: {
    en: ['Seagrass Trail', 'Lay out seagrass with your finger. {{name}} grazes along behind.', '{{name}} grazed the whole strip.'],
    de: ['Seegras auslegen', 'Leg mit dem Finger Seegras aus. {{name}} weidet hinterher.', '{{name}} hat den ganzen Streifen abgeweidet.'],
    es: ['Sendero de hierba marina', 'Reparte hierba marina con el dedo. {{name}} va pastando detrás.', '{{name}} ha pastado toda la franja.'],
  },
  basking_log: {
    en: ['Bask and Dip', 'Lead {{name}} up to the warm stone, then back into the water.', '{{name}} basked, then slipped into the water.'],
    de: ['Sonnen und baden', 'Führ {{name}} auf den warmen Stein und danach zurück ins Wasser.', '{{name}} hat sich gesonnt und ist ins Wasser geglitten.'],
    es: ['Sol y chapuzón', 'Lleva a {{name}} a la piedra cálida y luego de vuelta al agua.', '{{name}} ha tomado el sol y se ha metido en el agua.'],
  },
  still_basking: {
    en: ['Do Not Startle', '{{name}} is basking. One movement and it dives. Keep still.', '{{name}} stretched out all four legs and stayed.'],
    de: ['Nicht erschrecken', '{{name}} sonnt sich. Eine Bewegung, und das Tier taucht ab. Bleib still.', '{{name}} hat alle vier Beine ausgestreckt und ist geblieben.'],
    es: ['Sin asustar', '{{name}} toma el sol. Un movimiento y se zambulle. Quédate quieto.', '{{name}} ha estirado las cuatro patas y se ha quedado.'],
  },
  carry_to_water: {
    en: ['Carry to Water', 'A mother carries her young to the water. Take {{name}} there.', '{{name}} glides into the warm shallows.'],
    de: ['Zum Wasser tragen', 'Die Mutter trägt ihre Jungen zum Wasser. Bring {{name}} dorthin.', '{{name}} gleitet ins warme, flache Wasser.'],
    es: ['Llevar al agua', 'La madre lleva a sus crías al agua. Lleva a {{name}} hasta allí.', '{{name}} se desliza en el agua tibia y poco profunda.'],
  },
  safe_distance: {
    en: ['Keep Your Distance', 'Watch from the bank and do not move. Stress harms it more than hunger.', '{{name}} drifts in the water, only its eyes showing.'],
    de: ['Abstand halten', 'Schau vom Ufer aus zu und beweg dich nicht. Stress schadet mehr als Hunger.', '{{name}} treibt im Wasser, nur die Augen schauen heraus.'],
    es: ['Guardar distancia', 'Observa desde la orilla sin moverte. El estrés le daña más que el hambre.', '{{name}} flota en el agua y solo asoma los ojos.'],
  },
  burrow_rest: {
    en: ['Quiet at the Burrow', 'The burrow stays closed. Just listen and do not disturb.', '{{name}} sleeps on in the dark.'],
    de: ['Stille am Bau', 'Der Bau bleibt zu. Lausche nur und stör nicht.', '{{name}} schläft im Dunkeln weiter.'],
    es: ['Silencio en la madriguera', 'La madriguera sigue cerrada. Escucha sin molestar.', '{{name}} sigue durmiendo a oscuras.'],
  },
  bill_sense: {
    en: ['Hunt by Bill', '{{name}} dives with closed eyes. Tap when a faint pulse gives prey away.', '{{name}} found every crayfish with its bill alone.'],
    de: ['Mit dem Schnabel jagen', '{{name}} taucht mit geschlossenen Augen. Tipp, wenn ein schwacher Impuls Beute verrät.', '{{name}} hat jeden Krebs allein mit dem Schnabel gefunden.'],
    es: ['Cazar con el pico', '{{name}} bucea con los ojos cerrados. Toca cuando un leve impulso delate una presa.', '{{name}} ha encontrado cada cangrejo solo con el pico.'],
  },
};

export function momentCopy(id: MomentId, locale: AppLocale, name: string): MomentCopy {
  const [label, prompt, done] = COPY[id][locale];
  const fill = (text: string) => text.replaceAll('{{name}}', name);
  return { label, prompt: fill(prompt), done: fill(done) };
}
