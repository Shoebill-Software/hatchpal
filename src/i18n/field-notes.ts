import type { FieldNoteCounts, FieldNotePhase } from '@/domain/fieldNotes';
import type { SpeciesId } from '@/domain/types';

import type { AppLocale } from './locale';

type Row = readonly [en: string, de: string, es: string];

/**
 * The learning series of each species: three notes for the egg, four for the young animal, three for growing up.
 * They add to the three dossier facts and never repeat them.
 */
const NOTES: Record<SpeciesId, Record<FieldNotePhase, readonly Row[]>> = {
  silkie_chicken: {
    egg: [
      ['A hen turns her eggs many times a day. This keeps the embryo from sticking to the shell.', 'Eine Henne wendet ihre Eier viele Male am Tag. So klebt der Embryo nicht an der Schale fest.', 'La gallina gira sus huevos muchas veces al día. Así el embrión no se pega a la cáscara.'],
      ['The shell has thousands of tiny pores. Oxygen gets in through them, moisture and carbon dioxide get out.', 'Die Schale hat Tausende winzige Poren. Durch sie kommt Sauerstoff hinein, Feuchtigkeit und Kohlendioxid gehen hinaus.', 'La cáscara tiene miles de poros diminutos. Por ellos entra oxígeno y salen humedad y dióxido de carbono.'],
      ['Before hatching, chicks already peep inside the egg, and the hen answers with soft clucks.', 'Schon vor dem Schlupf piepsen Küken im Ei, und die Henne antwortet mit leisem Glucken.', 'Antes de nacer, los pollitos ya pían dentro del huevo y la gallina responde con cloqueos suaves.'],
    ],
    young: [
      ['Just before hatching, a chick draws the last of the yolk into its belly. It can live on that for the first days.', 'Kurz vor dem Schlupf zieht das Küken den restlichen Dotter in den Bauch. Davon kann es die ersten Tage leben.', 'Justo antes de nacer, el pollito absorbe el resto de la yema en el vientre. Con eso puede vivir los primeros días.'],
      ['Chicks learn what is good to eat by watching where the hen pecks.', 'Küken lernen, was essbar ist, indem sie zuschauen, wo die Henne pickt.', 'Los pollitos aprenden qué se come mirando dónde picotea la gallina.'],
      ['Chickens bathe in dust, not water. Dry soil helps against oil and mites in the feathers.', 'Hühner baden im Staub statt im Wasser. Trockene Erde hilft gegen Fett und Milben im Gefieder.', 'Las gallinas se bañan en polvo, no en agua. La tierra seca ayuda contra la grasa y los ácaros del plumaje.'],
      ['The pecking order is real. Even young chickens settle who gets to the buffet first.', 'Die Hackordnung gibt es wirklich. Schon junge Hühner klären, wer zuerst ans Buffet darf.', 'El orden de picoteo existe de verdad. Ya de jóvenes deciden quién va primero al bufé.'],
    ],
    older: [
      ['Silkies can hardly fly. Their soft feathers do not form a surface that carries them.', 'Seidenhühner können kaum fliegen. Ihre weichen Federn bilden keine tragende Fläche.', 'Las gallinas sedosas apenas vuelan. Sus plumas suaves no forman una superficie que las sostenga.'],
      ['Silkie hens love to brood. Breeders often let them hatch the eggs of ducks or pheasants.', 'Seidenhennen brüten besonders gern. Züchter legen ihnen oft auch Enten- oder Fasaneneier unter.', 'A las gallinas sedosas les encanta incubar. Los criadores a menudo les confían huevos de pato o faisán.'],
      ['In the 13th century, Marco Polo’s travel account mentioned chickens in China with hair like cats.', 'Schon im 13. Jahrhundert erwähnte Marco Polos Reisebericht Hühner in China, die Haare wie Katzen haben.', 'En el siglo XIII, el relato de Marco Polo ya mencionaba gallinas de China con pelo como el de los gatos.'],
    ],
  },
  japanese_quail: {
    egg: [
      ['A Japanese quail egg weighs only about ten grams. A hen’s egg is around six times as heavy.', 'Ein Ei der Japanwachtel wiegt nur etwa zehn Gramm. Ein Hühnerei ist rund sechsmal so schwer.', 'Un huevo de codorniz japonesa pesa solo unos diez gramos. El de gallina pesa unas seis veces más.'],
      ['The dark spots are added only in the last hours before laying. They lie right on the surface of the shell.', 'Die dunklen Flecken kommen erst in den letzten Stunden vor dem Legen dazu. Sie liegen ganz außen auf der Schale.', 'Las manchas oscuras se añaden en las últimas horas antes de la puesta. Están en la superficie de la cáscara.'],
      ['Quail chicks click to each other from egg to egg. That helps them hatch at nearly the same time.', 'Wachtelküken klicken sich von Ei zu Ei zu. So schlüpfen sie fast gleichzeitig.', 'Los polluelos de codorniz se comunican con chasquidos de huevo a huevo. Así nacen casi a la vez.'],
    ],
    young: [
      ['A freshly hatched quail weighs less than two sheets of printer paper.', 'Eine frisch geschlüpfte Wachtel wiegt weniger als zwei Blatt Druckerpapier.', 'Una codorniz recién nacida pesa menos que dos hojas de papel de impresora.'],
      ['Quail hatch with open eyes and down. Within hours they can run after their mother.', 'Wachteln schlüpfen mit offenen Augen und Flaum. Schon nach Stunden laufen sie der Mutter hinterher.', 'Las codornices nacen con los ojos abiertos y plumón. En pocas horas ya corren tras su madre.'],
      ['When danger comes near, quail press themselves flat to the ground. They fly up only at the last moment.', 'Kommt Gefahr näher, drücken sich Wachteln flach auf den Boden. Erst im letzten Moment fliegen sie auf.', 'Si se acerca un peligro, las codornices se aplastan contra el suelo. Solo alzan el vuelo en el último momento.'],
      ['Young quail need plenty of protein. That is why insects are high on their menu at first.', 'Junge Wachteln brauchen viel Eiweiß. Deshalb stehen am Anfang vor allem Insekten auf dem Speiseplan.', 'Las codornices jóvenes necesitan mucha proteína. Por eso al principio comen sobre todo insectos.'],
    ],
    older: [
      ['Few birds grow up faster: some hens lay their first egg at six or seven weeks old.', 'Kaum ein Vogel wird schneller erwachsen: Manche Hennen legen mit sechs bis sieben Wochen ihr erstes Ei.', 'Pocas aves maduran tan rápido: algunas hembras ponen su primer huevo con seis o siete semanas.'],
      ['In 1990, quail chicks hatched aboard the Mir space station. They were the first birds born in space.', '1990 schlüpften Wachtelküken auf der Raumstation Mir. Es waren die ersten im Weltall geborenen Vögel.', 'En 1990 nacieron codornices a bordo de la estación Mir. Fueron las primeras aves nacidas en el espacio.'],
      ['In Japan, quail were once kept for their voices. There were even singing contests.', 'In Japan hielt man Wachteln früher wegen ihrer Stimme. Es gab sogar Gesangswettbewerbe.', 'En Japón se criaban antiguamente por su voz. Incluso había concursos de canto.'],
    ],
  },
  peregrine_falcon: {
    egg: [
      ['Peregrines do not build a nest. They scrape a shallow hollow in gravel or soil and lay their eggs there.', 'Wanderfalken bauen kein Nest. Sie scharren eine flache Mulde in Kies oder Erde und legen die Eier hinein.', 'Los halcones peregrinos no construyen nido. Raspan un hueco en grava o tierra y ponen ahí los huevos.'],
      ['A clutch usually has three or four eggs. The female lays one about every two days.', 'Ein Gelege hat meist drei bis vier Eier. Das Weibchen legt etwa alle zwei Tage eines.', 'La puesta suele tener tres o cuatro huevos. La hembra pone uno cada dos días, más o menos.'],
      ['Both parents incubate. The female takes the larger share while the male hunts for both.', 'Beide Eltern brüten. Das Weibchen übernimmt den größeren Teil, das Männchen jagt für beide.', 'Incuban ambos padres. La hembra lo hace más tiempo y el macho caza para los dos.'],
    ],
    young: [
      ['Falcon chicks hatch with thin white down and closed eyes. They cannot keep themselves warm yet.', 'Falkenküken schlüpfen mit dünnem weißem Flaum und geschlossenen Augen. Wärmen können sie sich noch nicht selbst.', 'Los pollos de halcón nacen con un plumón blanco y fino y los ojos cerrados. Aún no pueden mantener su calor.'],
      ['At first the parents tear prey into tiny strips and pass them over with great care.', 'Anfangs zupfen die Eltern die Beute in winzige Streifen und reichen sie ganz vorsichtig weiter.', 'Al principio los padres desgarran la presa en tiras diminutas y las ofrecen con mucho cuidado.'],
      ['At about six weeks, young falcons make their first flight, often from a dizzying height.', 'Mit etwa sechs Wochen starten junge Falken zum ersten Flug, oft aus schwindelnder Höhe.', 'Con unas seis semanas los jóvenes halcones hacen su primer vuelo, a menudo desde una altura de vértigo.'],
      ['Parents drop prey in mid-air. That is how the young practise catching.', 'Die Eltern lassen Beute in der Luft fallen. So üben die Jungen das Fangen.', 'Los padres sueltan presas en el aire. Así practican los jóvenes la captura.'],
    ],
    older: [
      ['In their first year peregrines are brown with streaks. Slate grey and fine bars come with the moult.', 'Im ersten Jahr sind Wanderfalken braun und längs gestreift. Schiefergrau und feine Querbänder kommen erst mit der Mauser.', 'En su primer año son pardos con rayas verticales. El gris pizarra y las barras finas llegan con la muda.'],
      ['Females are clearly larger than males, by up to a third. Many birds of prey are like this.', 'Weibchen sind deutlich größer als Männchen, bis zu einem Drittel. Das ist bei vielen Greifvögeln so.', 'Las hembras son claramente más grandes que los machos, hasta un tercio. Ocurre en muchas rapaces.'],
      ['The pesticide DDT made their eggshells so thin that they broke. After bans, the falcons came back.', 'Das Insektengift DDT machte ihre Eischalen so dünn, dass sie zerbrachen. Nach Verboten kehrten die Falken zurück.', 'El insecticida DDT volvió tan finas las cáscaras que se rompían. Tras prohibirlo, los halcones regresaron.'],
    ],
  },
  barn_owl: {
    egg: [
      ['Barn owl eggs are plain white. Hidden in dark hollows, they need no camouflage.', 'Schleiereulen-Eier sind schlicht weiß. Im dunklen Versteck brauchen sie keine Tarnfarbe.', 'Los huevos de lechuza son blancos. Ocultos en huecos oscuros, no necesitan camuflaje.'],
      ['The female starts brooding with the first egg and lays another every two to three days. So the chicks hatch one by one.', 'Das Weibchen brütet ab dem ersten Ei und legt alle zwei bis drei Tage ein weiteres. Die Küken schlüpfen also nacheinander.', 'La hembra incuba desde el primer huevo y pone otro cada dos o tres días. Por eso las crías nacen una tras otra.'],
      ['Only the female sits on the eggs. The male brings her food night after night.', 'Nur das Weibchen sitzt auf den Eiern. Das Männchen bringt ihm Nacht für Nacht Futter.', 'Solo la hembra incuba. El macho le lleva comida noche tras noche.'],
    ],
    young: [
      ['In one nest, the oldest chick can be two weeks ahead of the youngest.', 'In einem Nest kann das älteste Küken dem jüngsten zwei Wochen voraus sein.', 'En un mismo nido, la cría mayor puede llevar dos semanas de ventaja a la menor.'],
      ['Barn owls do not hoot. Hungry young ones snore and hiss instead, all night long.', 'Schleiereulen rufen nicht „Hu-hu“. Hungrige Junge schnarchen und fauchen, und das die ganze Nacht.', 'Las lechuzas comunes no ululan. Las crías hambrientas roncan y bufan, y toda la noche.'],
      ['Older chicks sometimes share their food with younger ones. That is very rare among birds.', 'Ältere Küken geben manchmal Futter an jüngere ab. Das ist unter Vögeln sehr selten.', 'Las crías mayores a veces ceden comida a las menores. Es algo muy raro entre las aves.'],
      ['An owl can hardly move its eyes. Instead it turns its head by up to 270 degrees.', 'Eine Eule kann ihre Augen kaum bewegen. Dafür dreht sie den Kopf um bis zu 270 Grad.', 'La lechuza apenas puede mover los ojos. A cambio, gira la cabeza hasta 270 grados.'],
    ],
    older: [
      ['A barn owl catches several mice a night. Farmers like having one in the barn.', 'Eine Schleiereule fängt mehrere Mäuse pro Nacht. Auf Bauernhöfen ist sie deshalb gern gesehen.', 'Una lechuza captura varios ratones por noche. Por eso es bienvenida en las granjas.'],
      ['Barn owls live on every continent except Antarctica.', 'Schleiereulen leben auf allen Kontinenten außer der Antarktis.', 'Hay lechuzas de este grupo en todos los continentes salvo la Antártida.'],
      ['Snowy winters are hard for them. Mice stay under the snow, and barn owls store little fat.', 'Schneereiche Winter sind hart für sie. Die Mäuse bleiben unter dem Schnee, und Schleiereulen speichern wenig Fett.', 'Los inviernos con mucha nieve son duros: los ratones quedan debajo y las lechuzas guardan poca grasa.'],
    ],
  },
  snowy_owl: {
    egg: [
      ['The nest is just a hollow in the ground. The female scrapes it on a rise with a wide view.', 'Das Nest ist nur eine Mulde am Boden. Das Weibchen scharrt sie auf einer Anhöhe mit weiter Sicht.', 'El nido es solo un hueco en el suelo. La hembra lo excava en un alto con buena vista.'],
      ['The female broods from the first egg on. Her chicks hatch about two days apart.', 'Das Weibchen brütet vom ersten Ei an. Die Küken schlüpfen im Abstand von etwa zwei Tagen.', 'La hembra incuba desde el primer huevo. Las crías nacen con unos dos días de diferencia.'],
      ['Against the cold ground, bare skin on the mother’s belly warms the eggs. It is called a brood patch.', 'Trotz des kalten Bodens bleiben die Eier warm: Am Bauch hat die Mutter eine nackte Hautstelle, den Brutfleck.', 'Pese al suelo frío, los huevos siguen calientes: la madre tiene en el vientre una zona de piel desnuda, la placa incubatriz.'],
    ],
    young: [
      ['Chicks hatch in white down. It soon turns dark grey and hides them well on the summer tundra.', 'Die Küken schlüpfen mit weißem Flaum. Bald wird er dunkelgrau und tarnt sie gut in der sommerlichen Tundra.', 'Las crías nacen con plumón blanco. Pronto se vuelve gris oscuro y las oculta en la tundra de verano.'],
      ['The father hunts, the mother shares out the food. In good years, spare lemmings pile up around the nest.', 'Der Vater jagt, die Mutter verteilt das Futter. In guten Jahren stapeln sich rund ums Nest Lemminge als Vorrat.', 'El padre caza y la madre reparte. En años buenos se amontonan lemmings de reserva junto al nido.'],
      ['Snowy owl parents drive even arctic foxes and wolves away from their young.', 'Schnee-Eulen vertreiben sogar Polarfüchse und Wölfe von ihren Jungen.', 'Los búhos nivales ahuyentan de sus crías incluso a zorros árticos y lobos.'],
      ['Some geese nest close to snowy owls on purpose. The owls keep foxes away.', 'Manche Gänse brüten gezielt in der Nähe von Schnee-Eulen. Denn die Eulen halten Füchse fern.', 'Algunos gansos anidan a propósito cerca de los búhos nivales, porque estos alejan a los zorros.'],
      ['Young snowy owls leave the nest on foot at about three weeks, long before they can fly.', 'Junge Schnee-Eulen verlassen das Nest nach etwa drei Wochen zu Fuß, lange bevor sie fliegen können.', 'Las crías dejan el nido a pie con unas tres semanas, mucho antes de saber volar.'],
      ['Even before they fly, the chicks hop onto mounds and flap hard to train their wing muscles.', 'Schon vor dem ersten Flug hüpfen die Jungen auf Hügel und schlagen kräftig mit den Flügeln.', 'Antes de volar, los pollos suben a montículos y aletean con fuerza para entrenar las alas.'],
    ],
    older: [
      ['Males often turn almost pure white with age. Females usually keep dark bars.', 'Männchen werden mit dem Alter oft fast reinweiß. Weibchen behalten meist dunkle Querbänder.', 'Los machos suelen volverse casi blancos con la edad. Las hembras conservan barras oscuras.'],
      ['Some snowy owls spend the dark winter out on the sea ice and hunt seabirds there.', 'Manche Schnee-Eulen verbringen den dunklen Winter draußen auf dem Meereis und jagen dort Seevögel.', 'Algunos búhos nivales pasan el oscuro invierno sobre el hielo marino y cazan aves marinas.'],
      ['A grown snowy owl eats several lemmings a day. Over a year that can add up to more than a thousand.', 'Eine erwachsene Schnee-Eule frisst mehrere Lemminge am Tag. Im Jahr können es über tausend werden.', 'Un búho nival adulto come varios lemmings al día. En un año pueden ser más de mil.'],
      ['Dense feathers cover even their toes and claws, like built-in winter boots.', 'Dichte Federn bedecken sogar Zehen und Krallen, wie eingebaute Winterstiefel.', 'Plumas densas cubren incluso sus dedos y garras, como botas de invierno.'],
      ['Unlike most owls, snowy owls hunt in broad daylight during the Arctic summer.', 'Anders als die meisten Eulen jagen Schnee-Eulen im arktischen Sommer am helllichten Tag.', 'A diferencia de otros búhos, cazan a plena luz del día en el verano ártico.'],
      ['Their flight is almost silent. Soft fringes on the wing feathers break up the rushing air.', 'Ihr Flug ist fast lautlos. Weiche Fransen an den Schwungfedern brechen den Luftstrom.', 'Su vuelo es casi silencioso. Los flecos suaves de las plumas rompen el ruido del aire.'],
      ['In winters with few lemmings, snowy owls wander thousands of kilometres south, sometimes to airports.', 'In Wintern mit wenig Lemmingen ziehen sie Tausende Kilometer südwärts, manchmal bis zu Flughäfen.', 'En inviernos con pocos lemmings viajan miles de kilómetros al sur, a veces hasta aeropuertos.'],
    ],
  },
  mandarin_duck: {
    egg: [
      ['The mother pads the tree hole with down from her own breast.', 'Die Mutter polstert die Baumhöhle mit Daunen von ihrer eigenen Brust.', 'La madre forra el hueco del árbol con plumón de su propio pecho.'],
      ['She starts brooding only when the clutch is complete. That way all the ducklings hatch almost together.', 'Sie brütet erst, wenn das Gelege vollständig ist. So schlüpfen alle Küken fast gleichzeitig.', 'Solo empieza a incubar con la puesta completa. Así todos los patitos nacen casi a la vez.'],
      ['When she leaves to feed, she covers the eggs with down. It keeps them warm and hidden.', 'Verlässt sie das Nest zum Fressen, deckt sie die Eier mit Daunen zu. Das hält sie warm und versteckt.', 'Cuando sale a comer, cubre los huevos con plumón. Así siguen calientes y ocultos.'],
    ],
    young: [
      ['On jumping day the mother calls from the ground. One after another, the ducklings leap out.', 'Am Tag des Sprungs ruft die Mutter vom Boden aus. Ein Küken nach dem anderen hüpft hinaus.', 'El día del salto, la madre llama desde el suelo. Los patitos se lanzan uno tras otro.'],
      ['The ducklings are so light and fluffy that a fall of several metres does not hurt them.', 'Die Küken sind so leicht und flauschig, dass ihnen ein Sturz aus mehreren Metern nichts ausmacht.', 'Los patitos son tan ligeros y mullidos que una caída de varios metros no les hace daño.'],
      ['Sharp little claws help them climb the inside wall of the hole up to the exit.', 'Mit spitzen kleinen Krallen klettern sie an der Höhlenwand hoch bis zum Ausgang.', 'Con sus pequeñas garras afiladas trepan por la pared del hueco hasta la salida.'],
      ['Mandarin ducklings find their own food from the start. Insects are their favourite.', 'Mandarinküken suchen ihr Futter von Anfang an selbst. Am liebsten mögen sie Insekten.', 'Los patitos mandarines buscan su comida desde el principio. Prefieren los insectos.'],
    ],
    older: [
      ['After breeding, the drake loses his finery and looks much like the female. His red bill gives him away.', 'Nach der Brutzeit verliert der Erpel seine Pracht und ähnelt dem Weibchen. Nur der rote Schnabel verrät ihn.', 'Tras la cría, el macho pierde sus galas y se parece a la hembra. Su pico rojo lo delata.'],
      ['In autumn mandarins love acorns. They waddle through the woods to find them.', 'Im Herbst lieben Mandarinenten Eicheln. Dafür watscheln sie zu Fuß durch den Wald.', 'En otoño les encantan las bellotas. Para encontrarlas, recorren el bosque a pie.'],
      ['Mandarins come from East Asia. Birds that escaped from parks now also breed wild in Europe.', 'Mandarinenten stammen aus Ostasien. Aus Parks entflogene Vögel brüten heute auch wild in Europa.', 'Proceden de Asia oriental. Aves escapadas de parques crían hoy también en libertad en Europa.'],
    ],
  },
  mallard: {
    egg: [
      ['A mallard lays about one egg a day until the clutch is complete, often around ten.', 'Eine Stockente legt etwa ein Ei pro Tag, bis das Gelege voll ist. Oft sind es um die zehn.', 'El ánade real pone más o menos un huevo al día hasta completar la puesta, a menudo unos diez.'],
      ['The brown female is almost invisible on the nest. The colourful drake does not help with brooding.', 'Das braune Weibchen ist auf dem Nest kaum zu sehen. Der bunte Erpel hilft beim Brüten nicht mit.', 'La hembra parda casi no se ve en el nido. El vistoso macho no ayuda a incubar.'],
      ['Ducklings call to each other inside the egg before they hatch. The mother quacks back softly.', 'Entenküken rufen sich schon vor dem Schlupf im Ei zu. Die Mutter quakt leise zurück.', 'Los patitos se llaman dentro del huevo antes de nacer. La madre les responde con suaves graznidos.'],
    ],
    young: [
      ['In their first hours, ducklings learn who their mother is and follow her. This is called imprinting.', 'In den ersten Stunden lernen Küken, wer ihre Mutter ist, und folgen ihr. Das heißt Prägung.', 'En sus primeras horas los patitos aprenden quién es su madre y la siguen. Se llama impronta.'],
      ['The mother leads her brood to water within a day or so, sometimes over a kilometre away.', 'Schon nach etwa einem Tag führt die Mutter ihre Küken zum Wasser, manchmal über einen Kilometer weit.', 'En un día, más o menos, la madre lleva a sus crías al agua, a veces a más de un kilómetro.'],
      ['Ducklings are never fed by their mother. They snap up insects and small water animals themselves.', 'Entenküken werden nicht gefüttert. Sie schnappen selbst nach Insekten und kleinen Wassertieren.', 'La madre no da de comer a los patitos. Ellos mismos atrapan insectos y animalillos acuáticos.'],
      ['It takes about seven to eight weeks before young mallards can fly.', 'Es dauert etwa sieben bis acht Wochen, bis junge Stockenten fliegen können.', 'Los jóvenes ánades reales tardan unas siete u ocho semanas en volar.'],
    ],
    older: [
      ['Almost all domestic ducks descend from the mallard.', 'Fast alle Hausenten stammen von der Stockente ab.', 'Casi todos los patos domésticos descienden del ánade real.'],
      ['Mallards at the edge of a group sleep with one eye open. Half of the brain stays awake.', 'Am Rand einer Gruppe schlafen Stockenten mit einem offenen Auge. Eine Gehirnhälfte bleibt dabei wach.', 'En el borde del grupo, los ánades duermen con un ojo abierto. Medio cerebro sigue despierto.'],
      ['Mallards can take off almost straight up from the water. Diving ducks need a run-up.', 'Stockenten starten fast senkrecht vom Wasser. Tauchenten müssen dafür Anlauf nehmen.', 'Los ánades reales despegan del agua casi en vertical. Los patos buceadores necesitan carrerilla.'],
    ],
  },
  american_robin: {
    egg: [
      ['The female shapes the nest with her breast. Mud holds the grass and twigs together.', 'Das Weibchen formt das Nest mit der Brust. Schlamm hält Gras und Zweige zusammen.', 'La hembra da forma al nido con el pecho. El barro une la hierba y las ramitas.'],
      ['A robin usually lays three or four eggs, one a day.', 'Eine Wanderdrossel legt meist drei bis vier Eier, jeden Tag eines.', 'El petirrojo americano suele poner tres o cuatro huevos, uno al día.'],
      ['The mother leaves the eggs only for short breaks. She turns them several times a day.', 'Die Mutter verlässt die Eier nur für kurze Pausen. Mehrmals am Tag wendet sie sie.', 'La madre solo deja los huevos para breves descansos. Los gira varias veces al día.'],
    ],
    young: [
      ['Robins hatch blind and almost naked. After about two weeks they leave the nest.', 'Wanderdrosseln schlüpfen blind und fast nackt. Nach etwa zwei Wochen verlassen sie das Nest.', 'Nacen ciegos y casi desnudos. Unas dos semanas después dejan el nido.'],
      ['The bright yellow gape shows the parents in the dim nest where the food belongs.', 'Der leuchtend gelbe Rachen zeigt den Eltern im dämmrigen Nest, wo das Futter hingehört.', 'El interior amarillo del pico indica a los padres, en la penumbra del nido, dónde va la comida.'],
      ['The nestlings’ droppings come in a little sac. The parents carry it away and keep the nest clean.', 'Der Kot der Nestlinge kommt in einem Säckchen. Die Eltern tragen es fort und halten so das Nest sauber.', 'Los excrementos de las crías salen en una bolsita. Los padres se la llevan y mantienen limpio el nido.'],
      ['While the father still feeds the fledglings, the mother may already be starting the next brood.', 'Während der Vater die ausgeflogenen Jungen noch füttert, beginnt die Mutter oft schon die nächste Brut.', 'Mientras el padre aún alimenta a los volantones, la madre puede empezar ya la siguiente nidada.'],
    ],
    older: [
      ['Young robins have a spotted breast. The plain brick red comes later.', 'Junge Wanderdrosseln haben eine gefleckte Brust. Das einfarbige Ziegelrot kommt erst später.', 'Los jóvenes tienen el pecho moteado. El rojo ladrillo uniforme llega más tarde.'],
      ['In autumn and winter robins switch from worms to berries and fruit.', 'Im Herbst und Winter steigen Wanderdrosseln von Würmern auf Beeren und Früchte um.', 'En otoño e invierno cambian las lombrices por bayas y frutas.'],
      ['Outside the breeding season they sleep in large groups, sometimes many thousands in one place.', 'Außerhalb der Brutzeit schlafen sie in großen Gruppen, manchmal viele Tausend an einem Ort.', 'Fuera de la época de cría duermen en grandes grupos, a veces de muchos miles.'],
    ],
  },
  emperor_penguin: {
    egg: [
      ['Passing the egg from mother to father is risky. On the ice it can freeze within minutes.', 'Die Übergabe des Eies von der Mutter an den Vater ist heikel. Auf dem Eis kann es in wenigen Minuten erfrieren.', 'Pasar el huevo de la madre al padre es arriesgado. Sobre el hielo puede congelarse en minutos.'],
      ['Emperor penguins build no nest. A warm fold of skin covers the egg on the father’s feet.', 'Kaiserpinguine bauen kein Nest. Eine warme Hautfalte bedeckt das Ei auf den Füßen des Vaters.', 'Los pingüinos emperador no hacen nido. Un pliegue de piel cálida cubre el huevo sobre los pies del padre.'],
      ['During the long fast, a father can lose over a third of his body weight.', 'In der langen Fastenzeit kann ein Vater mehr als ein Drittel seines Gewichts verlieren.', 'Durante el largo ayuno, el padre puede perder más de un tercio de su peso.'],
    ],
    young: [
      ['If the mother is late, the father feeds the chick with a milky fluid from his gullet.', 'Kommt die Mutter spät, füttert der Vater das Küken mit einer milchigen Flüssigkeit aus der Speiseröhre.', 'Si la madre se retrasa, el padre alimenta a la cría con un líquido lechoso de su esófago.'],
      ['Parents and chick find each other by voice, even among thousands of penguins.', 'Eltern und Küken finden sich an der Stimme, selbst unter Tausenden Pinguinen.', 'Padres y cría se reconocen por la voz, incluso entre miles de pingüinos.'],
      ['At about seven weeks the chicks form groups. In these crèches they warm each other while both parents fish.', 'Mit etwa sieben Wochen schließen sich die Küken zu Gruppen zusammen. Sie wärmen sich, während beide Eltern fischen.', 'Con unas siete semanas las crías se agrupan. Se dan calor mientras ambos padres pescan.'],
      ['The chick’s face is white with a black cap. That makes it look very different from its parents.', 'Das Küken hat ein weißes Gesicht und eine schwarze Kappe. Damit sieht es ganz anders aus als seine Eltern.', 'La cría tiene la cara blanca y un gorro negro. Se ve muy distinta de sus padres.'],
    ],
    older: [
      ['No bird dives deeper. Emperor penguins have been measured at more than 500 metres.', 'Kein Vogel taucht tiefer. Bei Kaiserpinguinen wurden mehr als 500 Meter gemessen.', 'Ningún ave bucea más hondo. Se han medido inmersiones de más de 500 metros.'],
      ['Penguins can drink seawater. A gland above the eyes removes the extra salt.', 'Pinguine können Meerwasser trinken. Eine Drüse über den Augen entfernt das überschüssige Salz.', 'Los pingüinos pueden beber agua de mar. Una glándula sobre los ojos elimina el exceso de sal.'],
      ['Before launching out of the water, penguins release air from their feathers. The bubbles make them faster.', 'Vor dem Sprung aus dem Wasser lassen Pinguine Luft aus dem Gefieder. Die Bläschen machen sie schneller.', 'Antes de saltar del agua, sueltan aire de las plumas. Las burbujas los hacen más rápidos.'],
    ],
  },
  common_ostrich: {
    egg: [
      ['Several hens lay in the same nest. The main hen recognises her own eggs and keeps them in the middle.', 'Mehrere Hennen legen ins selbe Nest. Die Haupthenne erkennt ihre eigenen Eier und behält sie in der Mitte.', 'Varias hembras ponen en el mismo nido. La principal reconoce sus huevos y los deja en el centro.'],
      ['The grey-brown hen usually broods by day, the black male at night. Each is hard to see at that time.', 'Tagsüber brütet meist die graubraune Henne, nachts der schwarze Hahn. So fallen beide kaum auf.', 'De día suele incubar la hembra parda; de noche, el macho negro. Así ambos pasan desapercibidos.'],
      ['The shell is about two millimetres thick. The chick needs hours, sometimes days, to break free.', 'Die Schale ist etwa zwei Millimeter dick. Das Küken braucht Stunden, manchmal Tage, um sich zu befreien.', 'La cáscara mide unos dos milímetros de grosor. La cría tarda horas, a veces días, en salir.'],
    ],
    young: [
      ['A freshly hatched ostrich is already about as big as a chicken.', 'Ein frisch geschlüpfter Strauß ist schon etwa so groß wie ein Huhn.', 'Un avestruz recién nacido ya es más o menos del tamaño de una gallina.'],
      ['Several families often merge into one big group, guarded by just a few adults.', 'Oft schließen sich mehrere Familien zu einer großen Gruppe zusammen, bewacht von wenigen Erwachsenen.', 'Varias familias suelen unirse en un gran grupo vigilado por unos pocos adultos.'],
      ['When a predator comes, a parent may pretend to be injured and lure it away from the chicks.', 'Kommt ein Raubtier, stellt sich ein Elternteil manchmal verletzt und lockt es von den Küken weg.', 'Si llega un depredador, uno de los padres puede fingirse herido para alejarlo de las crías.'],
      ['Under the African sun, parents spread their wings to give the chicks shade.', 'In der afrikanischen Sonne breiten die Eltern ihre Flügel aus und spenden den Küken Schatten.', 'Bajo el sol africano, los padres abren las alas para dar sombra a las crías.'],
      ['Ostrich chicks grow fast: in their first months they can add around thirty centimetres a month.', 'Straußenküken wachsen rasant: In den ersten Monaten können es rund dreißig Zentimeter pro Monat sein.', 'Las crías crecen muy rápido: en sus primeros meses pueden sumar unos treinta centímetros al mes.'],
      ['To stay safe, chicks freeze flat on the ground with their necks stretched out like dry branches.', 'Bei Gefahr drücken sich Küken flach auf den Boden und strecken den Hals aus wie einen dürren Ast.', 'Ante el peligro, se aplastan en el suelo con el cuello estirado como una rama seca.'],
    ],
    older: [
      ['An ostrich eye is about five centimetres across. It is larger than the bird’s brain.', 'Ein Straußenauge misst etwa fünf Zentimeter. Es ist größer als das Gehirn.', 'El ojo del avestruz mide unos cinco centímetros. Es más grande que su cerebro.'],
      ['Ostriches do not bury their heads in the sand. They lower them to the ground to turn their eggs or to hide.', 'Strauße stecken den Kopf nicht in den Sand. Sie senken ihn zum Boden, um Eier zu wenden oder sich zu verstecken.', 'Los avestruces no entierran la cabeza. La bajan al suelo para girar los huevos o esconderse.'],
      ['Their wings are useless for flying but help them steer and balance at full speed.', 'Zum Fliegen taugen die Flügel nicht. Beim Rennen helfen sie, zu lenken und das Gleichgewicht zu halten.', 'Sus alas no sirven para volar, pero ayudan a girar y mantener el equilibrio en carrera.'],
      ['Ostriches have only two toes on each foot. The big inner toe carries most of their weight.', 'Strauße haben nur zwei Zehen pro Fuß. Die große Innenzehe trägt fast das ganze Gewicht.', 'Solo tienen dos dedos en cada pie. El dedo interior grande soporta casi todo su peso.'],
      ['At full speed, a single stride can span more than three metres.', 'Im vollen Lauf kann ein einziger Schritt mehr als drei Meter weit reichen.', 'A toda velocidad, una sola zancada puede superar los tres metros.'],
      ['Ostriches swallow pebbles on purpose. The stones help grind tough plants in the gizzard.', 'Strauße schlucken absichtlich Kieselsteine. Im Muskelmagen zermahlen sie damit zähe Pflanzen.', 'Tragan piedrecillas a propósito para moler las plantas duras en la molleja.'],
      ['Males can boom so deeply that it sounds like a distant lion.', 'Männchen können so tief brüllen, dass es aus der Ferne wie ein Löwe klingt.', 'Los machos pueden emitir un bramido tan grave que de lejos parece un león.'],
    ],
  },
  emu: {
    egg: [
      ['Freshly laid emu eggs are lighter green. They darken over the following days.', 'Frisch gelegte Emu-Eier sind heller grün. In den Tagen danach dunkeln sie nach.', 'Los huevos recién puestos son de un verde más claro. Se oscurecen en los días siguientes.'],
      ['The father lives mainly on his body fat for about eight weeks and leaves the nest only rarely.', 'Der Vater lebt rund acht Wochen vor allem von seinem Körperfett und verlässt das Nest nur selten.', 'El padre vive unas ocho semanas sobre todo de su grasa y casi no deja el nido.'],
      ['After laying, the mother often moves on. Sometimes she finds another mate in the same season.', 'Nach dem Legen zieht die Mutter oft weiter. Manchmal findet sie in derselben Saison noch einen Partner.', 'Tras la puesta, la madre suele marcharse. A veces encuentra otra pareja la misma temporada.'],
    ],
    young: [
      ['The stripes work like tall grass: they blur the outline of the chick.', 'Die Streifen wirken wie hohes Gras: Sie lösen den Umriss des Kükens auf.', 'Las rayas imitan la hierba alta: difuminan el contorno de la cría.'],
      ['The father defends his chicks fiercely, even against other emus.', 'Der Vater verteidigt seine Küken energisch, sogar gegen andere Emus.', 'El padre defiende a sus crías con fiereza, incluso de otros emúes.'],
      ['Emu chicks can leave the nest after just a few days and look for food with their father.', 'Schon nach wenigen Tagen verlassen Emu-Küken das Nest und suchen mit dem Vater nach Futter.', 'A los pocos días las crías dejan el nido y buscan comida con su padre.'],
      ['After about three to four months the stripes disappear.', 'Nach etwa drei bis vier Monaten verschwinden die Streifen.', 'A los tres o cuatro meses, más o menos, las rayas desaparecen.'],
      ['Young emus stay with their father for up to a year and a half before heading off alone.', 'Junge Emus bleiben bis zu eineinhalb Jahre beim Vater, bevor sie allein weiterziehen.', 'Los jóvenes emúes se quedan con su padre hasta año y medio antes de marcharse solos.'],
    ],
    older: [
      ['Females make a deep drumming sound with an air sac in the neck. It carries for up to two kilometres.', 'Weibchen trommeln tief mit einem Luftsack im Hals. Das ist bis zu zwei Kilometer weit zu hören.', 'Las hembras emiten un tamborileo grave con un saco de aire del cuello. Se oye hasta a dos kilómetros.'],
      ['The wings are only about twenty centimetres long and stay hidden under the plumage.', 'Die Flügel sind nur etwa zwanzig Zentimeter lang und bleiben unter dem Gefieder verborgen.', 'Las alas miden solo unos veinte centímetros y quedan ocultas bajo el plumaje.'],
      ['The emu stands on Australia’s coat of arms, next to a kangaroo.', 'Der Emu steht auf dem Wappen Australiens, gegenüber von einem Känguru.', 'El emú aparece en el escudo de Australia, frente a un canguro.'],
      ['Emus are surprisingly good swimmers and cross rivers when looking for fresh food.', 'Emus sind erstaunlich gute Schwimmer und durchqueren auf Futtersuche auch Flüsse.', 'Son nadadores sorprendentes y cruzan ríos cuando buscan alimento fresco.'],
      ['Each feather has two shafts growing from one root, which gives the plumage its shaggy look.', 'Jede Feder hat zwei Schäfte aus einer Wurzel. Das gibt dem Gefieder seinen zotteligen Look.', 'Cada pluma tiene dos raquis de una misma raíz, lo que da al plumaje su aspecto despeinado.'],
      ['Emus are famously curious and will trot over to inspect shiny or unfamiliar things.', 'Emus sind berühmt für ihre Neugier und traben gern heran, um fremde Dinge zu mustern.', 'Son famosos por su curiosidad y suelen acercarse al trote a curiosear objetos nuevos.'],
    ],
  },
  leopard_gecko: {
    egg: [
      ['Gecko eggs feel like parchment. They take up water from the ground and get heavier.', 'Gecko-Eier fühlen sich an wie Pergament. Sie nehmen Wasser aus dem Boden auf und werden schwerer.', 'Los huevos parecen de pergamino. Absorben agua del suelo y ganan peso.'],
      ['Incubation temperature decides the sex. Around 32 °C, mostly males hatch; when it is cooler, mostly females.', 'Die Bruttemperatur bestimmt das Geschlecht. Um 32 °C schlüpfen vor allem Männchen, bei kühleren Werten meist Weibchen.', 'La temperatura decide el sexo. A unos 32 °C nacen sobre todo machos; con menos calor, hembras.'],
      ['A female usually lays two eggs at a time and buries them in moist soil.', 'Ein Weibchen legt meist zwei Eier auf einmal und vergräbt sie in feuchter Erde.', 'La hembra suele poner dos huevos cada vez y los entierra en suelo húmedo.'],
    ],
    young: [
      ['Young leopard geckos have bands, not spots. The leopard pattern comes with age.', 'Junge Leopardgeckos sind gebändert und nicht gefleckt. Das Leopardenmuster kommt erst mit dem Alter.', 'De jóvenes tienen bandas, no manchas. El dibujo de leopardo llega con la edad.'],
      ['Before it pounces, a gecko often wags the tip of its tail, like a cat.', 'Bevor er zuschnappt, wackelt ein Gecko oft mit der Schwanzspitze, wie eine Katze.', 'Antes de atacar, el gecko suele mover la punta de la cola, como un gato.'],
      ['Frightened youngsters can scream surprisingly loudly to startle an enemy.', 'Erschrockene Jungtiere können überraschend laut schreien und so Feinde verblüffen.', 'Las crías asustadas pueden chillar muy fuerte para sorprender al enemigo.'],
      ['Leopard geckos probably see colours even in very dim light, when people see only grey.', 'Leopardgeckos sehen vermutlich selbst in tiefer Dämmerung noch Farben, wo wir nur Grau erkennen.', 'Es probable que vean colores incluso con muy poca luz, cuando nosotros solo vemos gris.'],
    ],
    older: [
      ['Leopard geckos are tidy. They usually pick one corner as their toilet and stick to it.', 'Leopardgeckos sind ordentlich. Sie suchen sich meist eine Ecke als Toilette aus und bleiben dabei.', 'Son animales limpios. Suelen usar siempre el mismo rincón como baño.'],
      ['Look into a gecko’s ear against the light and you can see through to the other side.', 'Schaut man einem Gecko gegen das Licht ins Ohr, kann man bis zur anderen Seite hindurchsehen.', 'Si miras el oído de un gecko a contraluz, puedes ver hasta el otro lado.'],
      ['With good care, leopard geckos often live for more than fifteen years.', 'Bei guter Pflege werden Leopardgeckos oft über fünfzehn Jahre alt.', 'Bien cuidados, a menudo viven más de quince años.'],
    ],
  },
  bearded_dragon: {
    egg: [
      ['The mother digs a burrow, lays about twenty eggs and covers them. Then she leaves them to the warm soil.', 'Die Mutter gräbt eine Höhle, legt etwa zwanzig Eier und deckt sie zu. Den Rest erledigt die warme Erde.', 'La madre excava, pone unos veinte huevos y los cubre. Del resto se encarga la tierra cálida.'],
      ['In very warm nests, embryos with male chromosomes can develop into females.', 'In sehr warmen Nestern können sich Embryonen mit männlichen Chromosomen zu Weibchen entwickeln.', 'En nidos muy cálidos, embriones con cromosomas de macho pueden desarrollarse como hembras.'],
      ['Shortly before hatching the egg looks dented and small drops may form on the shell.', 'Kurz vor dem Schlupf fällt das Ei etwas ein, und auf der Schale können kleine Tropfen stehen.', 'Poco antes de nacer, el huevo se hunde un poco y pueden aparecer gotitas en la cáscara.'],
    ],
    young: [
      ['Young dragons eat mainly insects. The share of plants grows as they do.', 'Junge Bartagamen fressen vor allem Insekten. Je größer sie werden, desto mehr Pflanzen kommen dazu.', 'Los jóvenes comen sobre todo insectos. Al crecer, aumenta la parte de plantas.'],
      ['To warm up, a dragon flattens its body and turns it towards the sun like a solar panel.', 'Zum Aufwärmen macht sich die Agame ganz flach und richtet den Körper zur Sonne aus, wie ein Solarmodul.', 'Para calentarse, aplana el cuerpo y lo orienta al sol como un panel solar.'],
      ['An open mouth on a hot perch is usually no threat. It lets off extra heat.', 'Ein offenes Maul am heißen Platz ist meist keine Drohung. So gibt die Agame überschüssige Wärme ab.', 'La boca abierta en un sitio caliente no suele ser una amenaza: así suelta calor.'],
      ['Head bobbing is a language: fast nods show strength, slow ones can mean “I give way”.', 'Kopfnicken ist eine Sprache: Schnelles Nicken zeigt Stärke, langsames kann „Ich gebe nach“ heißen.', 'Mover la cabeza es un lenguaje: rápido muestra fuerza; lento puede significar «me rindo».'],
      ['Young dragons sometimes wave one front arm in slow circles to say “I mean no trouble”.', 'Junge Bartagamen winken manchmal langsam mit einem Vorderarm: „Ich will keinen Ärger.“', 'A veces mueven una pata delantera en círculos lentos para decir que no buscan problemas.'],
    ],
    older: [
      ['Bearded dragons change shade: darker in the cool morning to soak up heat, lighter at midday.', 'Bartagamen ändern ihre Helligkeit: am kühlen Morgen dunkler, um Wärme zu tanken, mittags heller.', 'Cambian de tono: más oscuros en la mañana fresca para absorber calor, más claros a mediodía.'],
      ['When it rains, some dragons lower their heads and let the water run down to their mouths.', 'Bei Regen senken manche Bartagamen den Kopf und lassen das Wasser über den Körper zum Maul laufen.', 'Cuando llueve, algunos bajan la cabeza y dejan que el agua les corra hasta la boca.'],
      ['In the Australian winter they rest for weeks in a hiding place and barely eat.', 'Im australischen Winter ruhen sie wochenlang in einem Versteck und fressen kaum.', 'En el invierno australiano descansan semanas en un escondite y apenas comen.'],
      ['On top of the head sits a tiny third eye. It senses shadows from above, like a passing hawk.', 'Oben auf dem Kopf sitzt ein winziges drittes Auge. Es spürt Schatten von oben, etwa von Greifvögeln.', 'En lo alto de la cabeza tienen un diminuto tercer ojo que detecta sombras desde arriba.'],
      ['The spikes along the throat and sides look sharp, yet they are soft and flexible to the touch.', 'Die Stacheln an Kehle und Flanken wirken spitz, fühlen sich aber erstaunlich weich und biegsam an.', 'Las púas del cuello y los costados parecen duras, pero en realidad son blandas y flexibles.'],
      ['Bearded dragons shed in patches, not all at once like snakes.', 'Bartagamen häuten sich stückweise, nicht am Stück wie Schlangen.', 'Mudan la piel por partes, no de una sola pieza como las serpientes.'],
    ],
  },
  veiled_chameleon: {
    egg: [
      ['The eggs take about half a year. In the first months the embryo often hardly grows and seems to pause.', 'Die Eier brauchen rund ein halbes Jahr. In den ersten Monaten wächst der Embryo oft kaum und macht eine Art Pause.', 'Los huevos tardan cerca de medio año. En los primeros meses el embrión apenas crece, como en pausa.'],
      ['To lay, the female climbs down to the ground, digs a tunnel and fills it in again.', 'Zum Legen klettert das Weibchen auf den Boden, gräbt einen Gang und schüttet ihn wieder zu.', 'Para poner, la hembra baja al suelo, cava un túnel y lo vuelve a tapar.'],
      ['One clutch often holds several dozen eggs. The young never meet their mother.', 'In einem Gelege liegen oft mehrere Dutzend Eier. Ihre Mutter lernen die Jungen nie kennen.', 'Una puesta suele tener varias decenas de huevos. Las crías nunca conocen a su madre.'],
    ],
    young: [
      ['Hatchlings can shoot out their tongue and hunt tiny insects from their first days.', 'Schon in den ersten Tagen schießen die Kleinen ihre Zunge heraus und jagen winzige Insekten.', 'Desde los primeros días las crías lanzan la lengua y cazan insectos diminutos.'],
      ['Each foot has five toes, grouped in twos and threes. It grips a branch like a pair of tongs.', 'Jeder Fuß hat fünf Zehen, gebündelt zu zwei und drei. So greift er Äste wie eine Zange.', 'Cada pie tiene cinco dedos, unidos en grupos de dos y tres. Agarra las ramas como una pinza.'],
      ['Chameleons rock back and forth as they walk. They look like a leaf in the wind.', 'Beim Gehen wippen Chamäleons vor und zurück. So sehen sie aus wie ein Blatt im Wind.', 'Al caminar se balancean adelante y atrás. Parecen una hoja al viento.'],
      ['The tail is a fifth hand. It holds on tight, but unlike a gecko’s it does not grow back.', 'Der Schwanz ist wie eine fünfte Hand. Er hält sich fest, wächst aber anders als beim Gecko nicht nach.', 'La cola es como una quinta mano. Se sujeta con fuerza, pero, a diferencia de la del gecko, no vuelve a crecer.'],
    ],
    older: [
      ['Tiny crystals in the skin reflect light. When their spacing changes, so does the colour.', 'Winzige Kristalle in der Haut werfen Licht zurück. Ändert sich ihr Abstand, ändert sich die Farbe.', 'Diminutos cristales de la piel reflejan la luz. Si cambia su distancia, cambia el color.'],
      ['Veiled chameleons also eat leaves and flowers. That is unusual for chameleons.', 'Jemenchamäleons fressen auch Blätter und Blüten. Für Chamäleons ist das ungewöhnlich.', 'También comen hojas y flores, algo poco común entre los camaleones.'],
      ['They come from the mountains of Yemen and Saudi Arabia, where nights can be quite cool.', 'Sie stammen aus den Bergen im Jemen und in Saudi-Arabien. Dort werden die Nächte ziemlich kühl.', 'Proceden de las montañas de Yemen y Arabia Saudí, donde las noches pueden ser frescas.'],
    ],
  },
  ball_python: {
    egg: [
      ['Soon after laying, the eggs stick together. The clump loses less water and does not roll away.', 'Bald nach dem Legen kleben die Eier zusammen. So trocknen sie weniger aus und rollen nicht weg.', 'Poco después de la puesta, los huevos se pegan. Así pierden menos agua y no ruedan.'],
      ['The mother does not eat while she guards the clutch. That takes about two months.', 'Solange die Mutter das Gelege bewacht, frisst sie nichts. Das dauert etwa zwei Monate.', 'Mientras protege la puesta, la madre no come. Dura unos dos meses.'],
      ['Snake eggs must not be turned. The embryo is attached to the shell at the top.', 'Schlangeneier darf man nicht wenden. Der Embryo sitzt oben an der Schale fest.', 'Los huevos de serpiente no deben girarse. El embrión está fijado en la parte superior.'],
    ],
    young: [
      ['The hatchling slits the leathery shell with its egg tooth. It often rests in the egg for another day.', 'Mit dem Eizahn schlitzt das Jungtier die ledrige Schale auf. Oft ruht es danach noch einen Tag im Ei.', 'La cría corta la cáscara flexible con su diente de huevo. A menudo descansa dentro un día más.'],
      ['Snakes smell with their tongue. It carries scent to a sensitive organ in the roof of the mouth.', 'Schlangen riechen mit der Zunge. Sie bringt Duftstoffe zu einem feinen Sinnesorgan im Gaumen.', 'Las serpientes huelen con la lengua. Lleva los olores a un órgano sensible en el paladar.'],
      ['The halves of the lower jaw are joined by a stretchy band. That is how large prey fits in.', 'Die Hälften des Unterkiefers verbindet ein dehnbares Band. So passt auch große Beute hinein.', 'Las mitades de la mandíbula inferior se unen con un ligamento elástico. Así cabe una presa grande.'],
      ['Tiny spurs sit beside the vent. They are the remains of hind legs.', 'Neben der Kloake sitzen winzige Sporne. Sie sind Überreste von Hinterbeinen.', 'Junto a la cloaca hay unos espolones diminutos. Son restos de patas traseras.'],
      ['Young ball pythons can be picky eaters and sometimes skip meals for weeks without harm.', 'Junge Königspythons sind oft wählerisch und lassen manchmal wochenlang Mahlzeiten aus.', 'De jóvenes pueden ser exigentes y a veces pasan semanas sin comer sin que les haga daño.'],
      ['Heat-sensing pits along the upper lip let them detect warm prey even in pitch darkness.', 'Wärmegruben an der Oberlippe lassen sie warme Beute selbst in völliger Dunkelheit spüren.', 'Unas fosetas térmicas en el labio superior les permiten detectar presas calientes a oscuras.'],
    ],
    older: [
      ['In the wild, ball pythons often spend the day in rodent burrows or termite mounds.', 'In der Natur verbringen Königspythons den Tag oft in Nagerbauten oder Termitenhügeln.', 'En la naturaleza suelen pasar el día en madrigueras de roedores o termiteros.'],
      ['They can grow very old. One female in a US zoo laid eggs at over sixty.', 'Sie können sehr alt werden. Ein Weibchen in einem US-Zoo legte mit über sechzig Jahren noch Eier.', 'Pueden vivir muchos años. Una hembra de un zoo de EE. UU. puso huevos con más de sesenta.'],
      ['Ball pythons have no venom. They hold prey in their coils until its circulation stops.', 'Königspythons haben kein Gift. Sie umschlingen ihre Beute, bis deren Kreislauf stillsteht.', 'No tienen veneno. Aprietan a la presa con sus anillos hasta detener su circulación.'],
      ['When startled, a ball python curls into a tight ball with its head tucked safely inside.', 'Bei Schreck rollt sich ein Königspython eng zusammen und versteckt den Kopf sicher in der Mitte.', 'Si se asusta, se enrolla en una bola apretada con la cabeza bien protegida dentro.'],
      ['Adult ball pythons are night owls. By day they mostly rest hidden in a tight spot.', 'Erwachsene Königspythons sind nachtaktiv. Tagsüber ruhen sie am liebsten in engen Verstecken.', 'Los adultos son nocturnos. De día descansan casi siempre en escondites estrechos.'],
      ['They have no eyelids. A clear scale protects each eye like a built-in contact lens.', 'Sie haben keine Augenlider. Eine durchsichtige Schuppe schützt jedes Auge wie eine Kontaktlinse.', 'No tienen párpados. Una escama transparente protege cada ojo como una lentilla.'],
      ['In parts of West Africa, ball pythons have been respected as symbols of good fortune for centuries.', 'In Teilen Westafrikas gelten Königspythons seit Jahrhunderten als Glücksbringer.', 'En partes de África occidental se les respeta desde hace siglos como símbolo de buena suerte.'],
    ],
  },
  corn_snake: {
    egg: [
      ['The mother often hides her eggs in rotting wood or leaves. Decay there gives off warmth.', 'Die Mutter versteckt ihre Eier oft in morschem Holz oder Laub. Beim Verrotten entsteht dort Wärme.', 'La madre suele ocultar los huevos en madera podrida u hojas. Al descomponerse dan calor.'],
      ['The soft eggs take up water and swell. By hatching they are clearly larger than when laid.', 'Die weichen Eier nehmen Wasser auf und quellen. Vor dem Schlupf sind sie deutlich größer als beim Legen.', 'Los huevos blandos absorben agua y se hinchan. Antes de nacer son bastante más grandes que al ponerlos.'],
      ['Corn snakes leave their eggs after laying. The young manage alone from day one.', 'Kornnattern verlassen ihre Eier nach dem Legen. Die Jungen kommen vom ersten Tag an allein zurecht.', 'Tras la puesta, la madre se marcha. Las crías se valen solas desde el primer día.'],
    ],
    young: [
      ['Before a shed, the eyes turn milky blue. The snake sees poorly then and likes to be left alone.', 'Vor der Häutung werden die Augen milchig blau. Die Schlange sieht dann schlecht und will ihre Ruhe.', 'Antes de la muda, los ojos se ponen azul lechoso. Ve mal y prefiere que la dejen tranquila.'],
      ['Young corn snakes shed often because they grow fast. The old skin comes off like a sock.', 'Junge Kornnattern häuten sich oft, weil sie schnell wachsen. Die alte Haut streifen sie ab wie eine Socke.', 'De jóvenes mudan a menudo porque crecen rápido. La piel vieja sale como un calcetín.'],
      ['In the wild, the young often hunt small lizards and tree frogs. Mice come later.', 'In der Natur jagen Jungtiere oft kleine Echsen und Laubfrösche. Mäuse kommen später dazu.', 'En la naturaleza, las crías cazan lagartijas y ranas pequeñas. Los ratones llegan después.'],
      ['Snakes have no outer ears, yet they feel vibrations in the ground through their jaw.', 'Schlangen haben keine äußeren Ohren. Erschütterungen im Boden spüren sie über den Kiefer.', 'Las serpientes no tienen oídos externos, pero sienten las vibraciones del suelo con la mandíbula.'],
      ['A nervous corn snake may rattle the tip of its tail against dry leaves to sound bigger than it is.', 'Nervöse Kornnattern lassen die Schwanzspitze im Laub rasseln, um gefährlicher zu wirken.', 'Si está nerviosa, hace vibrar la punta de la cola en las hojas secas para parecer más peligrosa.'],
    ],
    older: [
      ['Edges on the belly scales grip the bark. A corn snake can climb almost straight up a tree.', 'Kanten an den Bauchschuppen greifen in die Rinde. So klettert eine Kornnatter fast senkrecht am Baum hoch.', 'Los bordes de las escamas del vientre se agarran a la corteza. Puede trepar un árbol casi en vertical.'],
      ['The name may come from corn stores, where these snakes hunted mice.', 'Der Name kommt vielleicht von Maisspeichern, in denen diese Schlangen Mäuse jagten.', 'Su nombre quizá venga de los graneros de maíz, donde cazaban ratones.'],
      ['Corn snakes are harmless to people, but are often mistaken for the venomous copperhead.', 'Kornnattern sind für Menschen harmlos, werden aber oft mit dem giftigen Kupferkopf verwechselt.', 'Son inofensivas para las personas, pero a menudo se confunden con la venenosa cabeza de cobre.'],
      ['Its belly has a black-and-white chequered pattern that looks a bit like Indian corn.', 'Der Bauch trägt ein schwarz-weißes Schachbrettmuster, das an bunte Maiskörner erinnert.', 'Su vientre tiene un dibujo ajedrezado en blanco y negro que recuerda al maíz moteado.'],
      ['Corn snakes are quiet escape artists. If a gap is wide enough for the head, the body follows.', 'Kornnattern sind stille Ausbruchskünstler. Passt der Kopf durch einen Spalt, folgt der Rest.', 'Son grandes escapistas: si la cabeza cabe por una rendija, pasa el resto del cuerpo.'],
      ['They are most active at dawn and dusk, when rodents are out and the sun is low.', 'Am aktivsten sind sie in der Dämmerung, wenn Nager unterwegs sind und die Sonne tief steht.', 'Son más activas al amanecer y al anochecer, cuando salen los roedores.'],
    ],
  },
  green_sea_turtle: {
    egg: [
      ['One nest holds around a hundred eggs. They are round and about the size of ping-pong balls.', 'In einem Nest liegen rund hundert Eier. Sie sind rund und etwa so groß wie Tischtennisbälle.', 'Un nido contiene cerca de cien huevos. Son redondos y del tamaño de una pelota de ping-pong.'],
      ['Warm sand produces more females, cooler sand more males. The climate affects the balance.', 'In warmem Sand entstehen mehr Weibchen, in kühlerem mehr Männchen. Das Klima beeinflusst also das Verhältnis.', 'La arena cálida produce más hembras y la fresca, más machos. El clima influye en el equilibrio.'],
      ['The hatchlings dig their way up together. Working as a team, they need several days.', 'Die Jungen graben sich gemeinsam nach oben. Auch als Team brauchen sie dafür mehrere Tage.', 'Las crías excavan juntas hacia la superficie. Incluso en equipo tardan varios días.'],
    ],
    young: [
      ['Hatchlings usually leave the nest at night. The sand is cooler and fewer predators see them.', 'Meist verlassen die Jungen das Nest nachts. Dann ist der Sand kühler, und weniger Feinde sehen sie.', 'Las crías suelen salir del nido de noche. La arena está más fresca y las ven menos depredadores.'],
      ['The dark back and pale belly are camouflage, from above and from below.', 'Dunkler Rücken, heller Bauch: Das tarnt im Meer von oben und von unten.', 'Lomo oscuro y vientre claro: un camuflaje visto desde arriba y desde abajo.'],
      ['After the beach, the young vanish for years in the open ocean. Researchers call them the lost years.', 'Nach dem Strand verschwinden die Jungen jahrelang im offenen Meer. Forscher nennen das die verlorenen Jahre.', 'Tras la playa, desaparecen años en mar abierto. Los científicos los llaman los años perdidos.'],
      ['Unlike pond turtles, sea turtles cannot pull their head and flippers into the shell.', 'Anders als Sumpfschildkröten können Meeresschildkröten Kopf und Flossen nicht in den Panzer ziehen.', 'A diferencia de los galápagos, no pueden esconder la cabeza ni las aletas en el caparazón.'],
    ],
    older: [
      ['The name comes from the greenish fat under the shell, not from the colour of the shell.', 'Der Name kommt vom grünlichen Fett unter dem Panzer, nicht von der Farbe des Panzers.', 'Su nombre viene de la grasa verdosa bajo el caparazón, no del color de este.'],
      ['When resting, a green turtle can stay under water for hours. When active it surfaces every few minutes.', 'In Ruhe bleibt eine Grüne Meeresschildkröte stundenlang unter Wasser. Ist sie aktiv, taucht sie alle paar Minuten auf.', 'En reposo puede pasar horas bajo el agua. Si está activa, sale cada pocos minutos.'],
      ['Sea turtles “cry” on the beach. Glands beside the eyes remove salt from the body.', 'Am Strand „weinen“ Meeresschildkröten. Drüsen neben den Augen befördern Salz aus dem Körper.', 'En la playa las tortugas «lloran». Unas glándulas junto a los ojos eliminan la sal del cuerpo.'],
    ],
  },
  painted_turtle: {
    egg: [
      ['The mother digs the nest with her hind legs. She never sees the eggs while she works.', 'Die Mutter gräbt das Nest mit den Hinterbeinen. Die Eier sieht sie dabei gar nicht.', 'La madre cava el nido con las patas traseras. Mientras trabaja, no llega a ver los huevos.'],
      ['Cooler nests mostly produce males, warmer ones mostly females.', 'Aus kühleren Nestern schlüpfen vor allem Männchen, aus wärmeren vor allem Weibchen.', 'De los nidos más frescos salen sobre todo machos; de los cálidos, hembras.'],
      ['In the north, many hatchlings stay in the nest underground until spring.', 'Im Norden bleiben viele Jungtiere nach dem Schlupf bis zum Frühling im Nest unter der Erde.', 'En el norte, muchas crías se quedan en el nido bajo tierra hasta la primavera.'],
    ],
    young: [
      ['A hatchling is about as big as a coin. Fish, frogs and birds are a danger to it.', 'Ein frisch geschlüpftes Jungtier ist etwa so groß wie eine Münze. Fische, Frösche und Vögel sind eine Gefahr.', 'Una cría es más o menos como una moneda. Peces, ranas y aves son un peligro.'],
      ['Hatchlings can survive temperatures below freezing. Their body fluid stays liquid while supercooled.', 'Jungtiere überstehen Temperaturen unter null Grad. Ihre Körperflüssigkeit bleibt dabei unterkühlt flüssig.', 'Las crías soportan temperaturas bajo cero. Sus líquidos corporales siguen sin congelarse.'],
      ['Young painted turtles eat mostly small animals. With age they add more water plants.', 'Junge Zierschildkröten fressen vor allem kleine Tiere. Später kommen mehr Wasserpflanzen dazu.', 'De jóvenes comen sobre todo animalillos. Con la edad añaden más plantas acuáticas.'],
      ['Painted turtles have no teeth. They bite with sharp horny edges on the jaw.', 'Zierschildkröten haben keine Zähne. Sie beißen mit scharfen Hornkanten am Kiefer.', 'No tienen dientes. Muerden con los bordes córneos y afilados de las mandíbulas.'],
      ['Hatchlings bask for hours on floating weeds. Warmth speeds up their digestion and growth.', 'Jungtiere sonnen sich stundenlang auf Wasserpflanzen. Wärme kurbelt Verdauung und Wachstum an.', 'Las crías toman el sol horas sobre plantas flotantes: el calor acelera su digestión y crecimiento.'],
      ['Even at a few weeks old, a painted turtle dives straight to the mud at the slightest shadow.', 'Schon mit wenigen Wochen taucht eine Zierschildkröte beim kleinsten Schatten sofort ab.', 'Con apenas unas semanas, se sumerge hacia el lodo ante la menor sombra.'],
    ],
    older: [
      ['As it grows, the shell sheds thin horny plates. New, larger ones lie underneath.', 'Beim Wachsen löst der Panzer dünne Hornplatten ab. Darunter liegen schon neue, größere.', 'Al crecer, el caparazón suelta finas placas córneas. Debajo ya hay otras más grandes.'],
      ['When space on a log is short, painted turtles stack up like plates to bask.', 'Wird der Platz auf dem Baumstamm knapp, stapeln sich Zierschildkröten beim Sonnen wie Teller.', 'Si falta sitio en el tronco, se apilan como platos para tomar el sol.'],
      ['In winter they rest at the bottom of the pond, often for months without coming up for air.', 'Im Winter ruhen sie am Teichgrund, oft monatelang, ohne zum Atmen aufzutauchen.', 'En invierno descansan en el fondo del estanque, a menudo meses sin salir a respirar.'],
      ['During courtship, the male swims backwards in front of the female and tickles her cheeks with his long claws.', 'Bei der Balz schwimmt das Männchen rückwärts vor dem Weibchen und kitzelt ihre Wangen mit langen Krallen.', 'En el cortejo, el macho nada hacia atrás ante la hembra y le acaricia las mejillas con sus largas uñas.'],
      ['Painted turtles cannot swallow food on land. They need water to push each bite down.', 'Zierschildkröten können an Land nicht schlucken. Sie brauchen Wasser, um jeden Bissen hinunterzuspülen.', 'No pueden tragar en tierra firme; necesitan el agua para pasar cada bocado.'],
      ['Their shell is not armour they can step out of: the spine and ribs are fused right into it.', 'Den Panzer können sie nicht ablegen: Wirbelsäule und Rippen sind fest mit ihm verwachsen.', 'No pueden salir de su caparazón: la columna vertebral y las costillas están soldadas a él.'],
      ['In the wild, some painted turtles live for more than forty years.', 'In freier Natur werden manche Zierschildkröten über vierzig Jahre alt.', 'En libertad, algunos galápagos pintados viven más de cuarenta años.'],
    ],
  },
  saltwater_crocodile: {
    egg: [
      ['The nest is a mound of plants and mud. As the plants rot, they warm the eggs.', 'Das Nest ist ein Hügel aus Pflanzen und Schlamm. Beim Verrotten wärmen die Pflanzen die Eier.', 'El nido es un montículo de plantas y barro. Al pudrirse, las plantas calientan los huevos.'],
      ['Nest temperature decides the sex. Most males hatch at around 32 °C.', 'Die Nesttemperatur bestimmt das Geschlecht. Bei etwa 32 °C schlüpfen die meisten Männchen.', 'La temperatura del nido decide el sexo. A unos 32 °C nacen más machos.'],
      ['The young call from inside the egg. Then the mother opens the nest and helps them out.', 'Die Jungen rufen schon im Ei. Dann öffnet die Mutter das Nest und hilft ihnen heraus.', 'Las crías llaman desde el huevo. Entonces la madre abre el nido y las ayuda a salir.'],
    ],
    young: [
      ['A hatchling is only about thirty centimetres long. It starts with insects, crabs and small fish.', 'Ein frisch geschlüpftes Krokodil ist nur etwa dreißig Zentimeter lang. Es beginnt mit Insekten, Krebsen und kleinen Fischen.', 'Al nacer mide solo unos treinta centímetros. Empieza con insectos, cangrejos y pececillos.'],
      ['Only very few hatchlings grow up. Birds, fish and larger crocodiles eat many of them.', 'Nur sehr wenige Jungtiere werden groß. Vögel, Fische und größere Krokodile fressen viele von ihnen.', 'Muy pocas crías llegan a adultas. Aves, peces y cocodrilos mayores se comen muchas.'],
      ['A clear third eyelid slides over the eye like diving goggles.', 'Ein durchsichtiges drittes Augenlid schiebt sich wie eine Taucherbrille über das Auge.', 'Un tercer párpado transparente cubre el ojo como unas gafas de buceo.'],
      ['Crocodiles replace their teeth all their lives. A new one already waits under each tooth.', 'Krokodile wechseln ihr Leben lang die Zähne. Unter jedem Zahn wartet schon der nächste.', 'Los cocodrilos cambian de dientes toda la vida. Bajo cada diente espera ya otro.'],
      ['A mother crocodile often stays near her hatchlings for weeks and answers their distress calls.', 'Die Mutter bleibt oft wochenlang in der Nähe der Jungen und reagiert auf ihre Hilferufe.', 'La madre suele quedarse semanas cerca de las crías y acude a sus llamadas de auxilio.'],
      ['Young crocodiles hunt mainly at night, waiting motionless with only eyes and nostrils above water.', 'Junge Krokodile jagen vor allem nachts und lauern reglos, nur Augen und Nasenlöcher über Wasser.', 'Cazan sobre todo de noche, inmóviles con solo los ojos y las fosas nasales fuera del agua.'],
    ],
    older: [
      ['No other living animal has a stronger measured bite. The muscles for opening the mouth are weak.', 'Bei keinem heute lebenden Tier wurde ein stärkerer Biss gemessen. Die Muskeln zum Öffnen sind dagegen schwach.', 'En ningún animal vivo se ha medido una mordida más fuerte. En cambio, los músculos para abrir la boca son débiles.'],
      ['On long journeys, saltwater crocodiles ride ocean currents and save energy.', 'Auf langen Reisen lassen sich Leistenkrokodile von Meeresströmungen tragen und sparen so Kraft.', 'En los viajes largos se dejan llevar por las corrientes marinas y ahorran energía.'],
      ['Birds are the closest living relatives of crocodiles, not lizards.', 'Die nächsten lebenden Verwandten der Krokodile sind Vögel, nicht Echsen.', 'Los parientes vivos más cercanos de los cocodrilos son las aves, no los lagartos.'],
      ['Saltwater crocodiles have salt glands on their tongue, so they can live in both rivers and the open sea.', 'Salzdrüsen auf der Zunge erlauben es ihnen, in Flüssen genauso wie im offenen Meer zu leben.', 'Tienen glándulas de sal en la lengua, así que pueden vivir tanto en ríos como en mar abierto.'],
      ['A fleshy valve at the back of the throat lets them open their jaws under water without drowning.', 'Eine Hautklappe im Rachen erlaubt es ihnen, unter Wasser das Maul zu öffnen, ohne zu ertrinken.', 'Una válvula carnosa en la garganta les permite abrir la boca bajo el agua sin ahogarse.'],
      ['Tiny dark dots around the jaws sense the faintest ripples in the water, even in the dark.', 'Winzige dunkle Punkte am Kiefer spüren selbst im Dunkeln feinste Wellen im Wasser.', 'Diminutos puntos oscuros en las mandíbulas detectan las ondas más leves, incluso a oscuras.'],
      ['Adult males can grow over five metres long and weigh as much as a small car.', 'Erwachsene Männchen werden über fünf Meter lang und so schwer wie ein Kleinwagen.', 'Los machos adultos superan los cinco metros y pueden pesar tanto como un coche pequeño.'],
    ],
  },
  platypus: {
    egg: [
      ['Platypus eggs are less than two centimetres long. Their shell is soft and leathery.', 'Die Eier des Schnabeltiers sind keine zwei Zentimeter lang. Ihre Schale ist weich und ledrig.', 'Los huevos miden menos de dos centímetros. Su cáscara es blanda y flexible.'],
      ['The mother curls up and holds the eggs between her belly and tail.', 'Die Mutter rollt sich zusammen und hält die Eier zwischen Bauch und Schwanz.', 'La madre se enrosca y sujeta los huevos entre el vientre y la cola.'],
      ['She seals the burrow with plugs of earth. They help against floods and intruders.', 'Den Bau verschließt sie mit Pfropfen aus Erde. Das hilft gegen Hochwasser und Eindringlinge.', 'Cierra la madriguera con tapones de tierra. Ayudan contra crecidas e intrusos.'],
    ],
    young: [
      ['A newly hatched platypus is hardly bigger than a bean.', 'Ein frisch geschlüpftes Schnabeltier ist kaum größer als eine Bohne.', 'Un ornitorrinco recién nacido es poco más grande que una alubia.'],
      ['Platypuses have no teats. The young lick the milk from two patches of skin.', 'Schnabeltiere haben keine Zitzen. Die Jungen lecken die Milch von zwei Hautfeldern.', 'No tienen pezones. Las crías lamen la leche de dos zonas de la piel.'],
      ['The young stay in the burrow for about three to four months before they first swim.', 'Etwa drei bis vier Monate bleiben die Jungen im Bau, bevor sie zum ersten Mal schwimmen.', 'Las crías pasan unos tres o cuatro meses en la madriguera antes de nadar por primera vez.'],
      ['The young have small teeth but soon lose them. Adults grind food with horny plates.', 'Jungtiere haben kleine Zähne, verlieren sie aber bald. Erwachsene zermahlen ihr Futter mit Hornplatten.', 'Las crías tienen dientes pequeños que pronto pierden. Los adultos muelen con placas córneas.'],
    ],
    older: [
      ['When the first skin reached Europe around 1799, scholars suspected a fake: a duck’s bill sewn onto a beaver.', 'Als um 1799 das erste Fell nach Europa kam, vermuteten Gelehrte eine Fälschung: einen angenähten Entenschnabel.', 'Cuando la primera piel llegó a Europa hacia 1799, los sabios sospecharon un fraude: un pico de pato cosido.'],
      ['Under ultraviolet light, its brown fur glows blue-green. Nobody knows yet what for.', 'Unter UV-Licht leuchtet das braune Fell blaugrün. Wozu, weiß noch niemand.', 'Bajo luz ultravioleta, su pelaje pardo brilla verde azulado. Nadie sabe aún para qué.'],
      ['It collects prey in its cheeks under water and chews only once it is back at the surface.', 'Unter Wasser sammelt es Beute in den Backen. Gekaut wird erst wieder an der Oberfläche.', 'Bajo el agua guarda las presas en las mejillas. Solo mastica al volver a la superficie.'],
    ],
  },
};

const COLUMN: Record<AppLocale, 0 | 1 | 2> = { en: 0, de: 1, es: 2 };

export function fieldNoteTexts(speciesId: SpeciesId, phase: FieldNotePhase, locale: AppLocale): string[] {
  return NOTES[speciesId][phase].map((row) => row[COLUMN[locale]]);
}

export function fieldNoteCounts(speciesId: SpeciesId): FieldNoteCounts {
  return {
    egg: NOTES[speciesId].egg.length,
    young: NOTES[speciesId].young.length,
    older: NOTES[speciesId].older.length,
  };
}
