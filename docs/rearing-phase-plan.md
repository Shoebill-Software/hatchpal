# HatchPal: Plan für die Aufzuchtphase

> ## Oberste Vorgabe: Weltklasse
>
> **Die Aufzuchtphase und die gesamte App MÜSSEN extrem hochwertig sein und in der Top-Liga der besten Apps weltweit mitspielen. Jede Design-, Technik- und Gameplay-Entscheidung wird an diesem Anspruch gemessen. Diese Vorgabe steht über allen anderen Anforderungen in dieser Datei.**
>
> - **Bei Konflikten** gewinnt die hochwertigere Lösung. Umfang, Tempo und Termin geben nach, nicht die Qualität. Lieber weniger Arten in Spitzenqualität als viele mittelmäßige.
> - **Prüffrage vor jeder Freigabe:** Würde dieses Detail neben den besten Apps der Welt bestehen? Bei Nein oder Unsicherheit wird es überarbeitet oder weggelassen.
> - **Der Maßstab umfasst alles:** Bild, Bewegung, Ton, Haptik, Texte, Bedienung, Leistung, Stabilität, Barrierefreiheit und Fairness.
> - **Bestehende Bereiche**, die an die Aufzucht anschließen, werden auf dasselbe Niveau gebracht.
> - Hochwertig heißt auch ehrlich, sicher und zuverlässig. Der Anspruch rechtfertigt keine Abstriche bei Datenschutz, Tierwohl, Offline-Nutzung oder fairen Käufen.

> ## Zweite übergeordnete Vorgabe: Expertenniveau der Umsetzung
>
> **Der Agent, der diese Planung umsetzt, ist ein absoluter Experte für UI- und UX-Design und zugleich Softwareingenieur für Apps auf höchstem Niveau. Alle Umsetzungsentscheidungen MÜSSEN diesem Kompetenzniveau entsprechen.**
>
> - **Als Designer** beherrscht er Komposition, Typografie, Farbe, Bewegung, Ton, Haptik, Barrierefreiheit und die Plattformregeln. Er prüft sein Ergebnis im laufenden Produkt und überarbeitet es, statt den ersten brauchbaren Entwurf zu akzeptieren.
> - **Als Ingenieur** liefert er klare Architektur, strikte Typen, verlässliche Daten, flüssige Leistung und aussagekräftige Tests. Er misst, statt zu vermuten.
> - **Als Verantwortlicher** denkt er mit: Er erkennt schwache Vorgaben, begründet Abweichungen und legt wesentliche Änderungen Bastian vor. Er meldet offen, was nicht geprüft ist oder den Anspruch noch nicht erfüllt.

Stand: 27.12.2026, Codebasis v1.0.14. Dies ist eine Spezifikation ohne Implementierungscode. Sie richtet sich an den Agenten, der das Feature baut.

**Lesehilfe:** „MUSS“ ist verbindlich. „Standard“ ist die empfohlene Vorgabe, solange Bastian nichts anderes entscheidet (Abschnitt 15). **[A]** markiert Annahmen: Spielwerte oder Fachwissen ohne in dieser Recherche belegte Quelle. Sie sind vor dem Release fachlich zu prüfen. Quellen stehen in Abschnitt 17. Abschnitt 16 widerspricht einzelnen Vorgaben bewusst und sollte vor Beginn der Umsetzung gelesen werden.

## 1. Leitlinien: gelten für alle visuellen und interaktiven Elemente

1. **Bestmögliches Modell, kein Kompromiss.** Das gilt in beiden Bedeutungen:
   - *Tiermodelle:* Jede Art erhält eine eigene, anatomisch stimmige Figur je Entwicklungsphase. Ein verkleinertes erwachsenes Tier, eine bloße Silhouette oder ein generischer Platzhalter ist keine zulässige Endfassung.
   - *KI-Modell für die Umsetzung:* Das stärkste zum Umsetzungszeitpunkt verfügbare Modell mit hoher Denkstufe verwenden, besonders für Figuren, Animation und Simulationslogik. Keine Herabstufung aus Kosten- oder Tempogründen.
2. **So schön wie technisch möglich.** Licht, Material, Bewegung und Komposition haben Premium-Niveau. Eine Art wird erst freigegeben, wenn sie die Qualitätsprüfung in 5.5 besteht.
3. **Spaßig und angenehm.** Jede Aktion fühlt sich körperlich an, reagiert sofort und endet mit einer liebenswerten Reaktion des Tiers. Pflege ist ein kurzer, schöner Moment, keine Pflichtliste.
4. **Engagement durch Zuneigung und Neugier.** Sichtbares Wachstum, kleine Überraschungen und Vorfreude bringen Nutzer zurück. Verboten sind Schuldgefühle, Serien, die bei einer Pause verfallen, künstliche Verknappung und bezahlte Rettung.
5. **Echte Zeit, offline.** Ein Tag ist ein Kalendertag. Kein Zeitraffer, kein Server.
6. **Kein Tod.** Vernachlässigung ist spürbar und immer umkehrbar. Das entspricht der bestehenden Regel, dass `healthIndex` nie zum Tod führt.

## 2. Ausgangslage und Zielablauf

**Heute:** `NestScreen` zeigt bei Schlupfreife `HatchingCeremony`. Danach folgen `markHatched()`, `archiveSpecimen()`, `abandonActivePet()` und der Wechsel nach `/sanctuary`. Das Tier entwickelt sich dort nicht weiter.

**Künftig:**

1. Ei ist bereit → filmischer Schlupf (Abschnitt 3).
2. Name vergeben → Tier wird wie bisher archiviert, zusätzlich entsteht ein Aufzuchtdatensatz. Das Nest wird frei.
3. Nur beim ersten Schlupf dieser Art: Schlupf-Belohnung (Abschnitt 9).
4. Nahtloser Übergang in die neue Aufzuchtansicht `/rearing/[specimenId]`.
5. Pflege und Wachstum in Echtzeit über die Phasen 0, 20, 40, 60, 80 und 100 %.
6. Abschlusszeremonie. Nur beim ersten erfolgreichen Abschluss dieser Art: Aufzucht-Belohnung.
7. Das Tier lebt dauerhaft und ohne Pflegepflicht im Refugium.

Die Archivierung MUSS beim Schlupf bleiben, weil `hatchedArchive` das zweite Nest und die Keeper-Meilensteine steuert.

**Gleichzeitige Pflege (Standard):** Höchstens drei Tiere sind in eigener Pflege. Weitere betreut die „Station“: Sie wachsen normal, stellen keine Aufgaben und lassen sich jederzeit eintauschen. So führt Sammeln nicht zu Überlastung.

## 3. Schlüpf-Transition

Die Szene ersetzt den Inhalt von `HatchingCeremony`. Sie verwendet das echte Ei der Art (Form, Farbe, Sprenkelung aus `species.egg.nest`). Die sechs Berührungen bleiben, damit der Nutzer das Tempo bestimmt.

| Akt | Dauer | Bild | Ton und Haptik |
|---|---|---|---|
| 1. Stille | 1,2 s | Umgebung dunkelt ab, warmes Licht im Ei, Atembewegung, Schatten des Tiers | Raumklang wird leiser, `heartbeat`, `internal_peep` |
| 2. Anpicken | Tipp 1–2 | Kleines Loch an der getippten Stelle, erste Splitter, Ei neigt sich | `pip_tap`, Medium |
| 3. Risse | Tipp 3–4 | Risse wachsen verzweigt vom Loch aus; Licht tritt aus | `shell_crack`, Medium |
| 4. Erster Blick | Tipp 5, danach 1,4 s | Ein Schalenstück fällt; Schnabel, Schnauze oder Auge erscheint, kurze Pause | leiser Artenruf, Light |
| 5. Durchbruch | Tipp 6, 0,9 s | Kappe hebt sich mit Drehung, 12–18 Schalenstücke, Lichtstaub | lautes `shell_crack`, Success |
| 6. Hervorkommen | 2,2–3,0 s | Kopf, dann Schultern und Körper; das Tier ruht erschöpft in der Schale | `hatch_call`, danach Stille |
| 7. Erster Kontakt | nutzergesteuert | Tier hebt den Kopf und schaut zum Nutzer; Namensfeld gleitet ein | weicher Akkord `first_breath` |
| 8. Übergang | 1,2 s | Schale wird zum weichen Nest, Kamera fährt zurück, Pflegeumgebung blendet um dasselbe Tier auf | Umgebungsklang der Art |

**Verbindliche Details**

- Nach 4 s ohne Berührung pulsiert eine sanfte Hilfe. Nach 12 s macht das Tier selbst einen Fortschritt. Die Szene kann also nicht steckenbleiben.
- Das Tier wird zwischen Akt 6 und der Aufzuchtansicht nicht ausgetauscht. Position, Größe, Pose und Licht werden als Startzustand übergeben. Kein leerer Bildschirm und kein Ladezustand.
- Die Namenseingabe darf das Tier nicht verdecken. Leerer Name nutzt den bisherigen Rückfallwert.
- **Artgerechte Varianten:** Küken picken mit Eizahn. Schlangen schlitzen die weiche Schale und schauen zunächst nur heraus. Gecko, Bartagame, Chamäleon und Schildkröten drücken die Schale auf. Beim Krokodil ruft das Tier vor dem Durchbruch. Das Schnabeltier hat ein kleines, weiches Ei und zeigt danach einen blinden, nackten Nestling in Nahaufnahme.
- Nesthocker wirken nach dem Schlupf klein und schutzbedürftig, aber nie abstoßend: warmes Licht, weiche Hautfarben, halb im Nest gebettet.
- **Bewegung reduziert:** Drei ruhige Überblendungen ohne Splitterflug oder Kamerafahrt, gleiche Haptik und gleicher Inhalt. **Screenreader:** Aktion „Beim Schlüpfen helfen“, Fortschritt „x von 6“, Ansage jedes Aktes.
- Nach einem Abbruch beginnt die Szene neu, solange nicht archiviert wurde. Danach öffnet die App direkt die Aufzucht.

## 4. Zeitraum, Wachstum und Phasen

### 4.1 Zeitraum je Art

`rearingDays` ist unabhängig von `adultMaturationDays`. Bei 16 Arten sind beide gleich. Vier Arten erhalten einen eigenen Wert:

| Art | Bisher | Aufzucht | Abschluss | Begründung |
|---|---:|---:|---|---|
| Kaiserpinguin | 1460 | 150 | selbstständig | Küken werden mit etwa fünf Monaten flügge |
| Suppenschildkröte | 730 | 365 | selbstständig | Einjährige Tiere werden in Schutzprogrammen ausgewildert; Reife dauert 27–50 Jahre |
| Zierschildkröte | 2555 | 1095 | erwachsen | Männchen werden meist mit 2–4 Jahren reif |
| Leistenkrokodil | 4380 | 1095 | selbstständig | Spielgrenze [A]; echte Reife erst mit etwa 10–16 Jahren |

„Selbstständig“ gilt spielerisch als vollständige Aufzucht. Die Texte dürfen das Tier dann aber nicht „ausgewachsen“ nennen. Es wächst danach passiv in Echtzeit weiter, ohne Pflegepflicht und ohne zweite Belohnung.

`adultMaturationDays` der Suppenschildkröte ist biologisch falsch, denn 150 kg nach zwei Jahren sind unmöglich. Standard: auf 10.950 Tage (30 Jahre) korrigieren und alle abhängigen Texte, Journalansichten und Tests anpassen.

### 4.2 Wachstumsuhr

- `ageDays`: echtes Alter seit Schlupf, aus geprüften Epochen.
- `growthDays`: biologischer Fortschritt. Er kann bei schlechter Versorgung zurückbleiben, aber nie vor dem echten Alter liegen.
- `progress = growthDays / rearingDays`, begrenzt auf 0 bis 1.

| Verfassung | Wachstumstempo |
|---|---:|
| gut oder rundlich | 1,0 |
| dünn oder deutlich zu schwer | 0,8 |
| geschwächt oder krank | 0,5 |
| Erholung mit Rückstand, seit mindestens 48 h gut versorgt | 1,1, bis `growthDays` das echte Alter erreicht |

Der Rückstand ist auf 15 % von `rearingDays` begrenzt. Ein erreichter Schwellenwert geht nie wieder verloren.

### 4.3 Zwei Ebenen der Darstellung

1. **Fünf Meilensteine** bei 20, 40, 60, 80 und 100 % mit kleiner Zeremonie und Eintrag ins Tagebuch.
2. **Stetige Entwicklung dazwischen:** Größe, Proportionen, Gefieder, Farbe und Verhalten ändern sich fließend anhand artspezifischer Stützpunkte in Tagen. Das ist nötig, weil große Veränderungen oft vor 20 % liegen. Eine Wanderdrossel fliegt nach etwa 13 Tagen aus, 20 % entsprechen aber 18 Tagen.

Es gibt keine tägliche Fortschrittsanzeige. Nutzer sehen Phase, nächste Veränderung und eine ungefähre Zeit („in etwa drei Wochen“), keine Tagesliste.

### 4.4 Gewicht und Größe

Bestehende Werte für Schlupf und erwachsenes Tier bleiben Grundlage. Neue Gewichtsstützpunkte je Art ersetzen in der Aufzucht die allgemeine logistische Kurve, wo diese falsch wäre. Beispiele: Schleiereulen sind mit sechs Wochen teils schwerer als Erwachsene; Pinguine werden mit etwa der Hälfte des Erwachsenengewichts flügge; einjährige Suppenschildkröten wiegen etwa 1,3–3 kg. Bei den drei „selbstständigen“ Arten zeigt Phase 100 % das reale Gewicht dieses Alters.

Da echte Größen auf dem Bildschirm unlesbar wären, wächst die Figur gedämpft: 100 % ist etwa 2,2-mal so hoch wie der Schlüpfling. Eine Vergleichsgröße (Hand, Tasse, Mensch) zeigt auf Wunsch den echten Maßstab.

## 5. Visualisierung

### 5.1 Stil

Gemalte Naturkundeillustration mit weichem Studiolicht: naturnahe Anatomie, leicht vergrößerte Augen, feine Federn und Schuppen, warme Schatten. Kein Clipart, keine harten Comicumrisse, kein Fotorealismus. Palette und Typografie folgen `useNestPalette`.

### 5.2 Technik

**Standard: Skia-Figuren auf Basis von `@shopify/react-native-skia`**, das bereits im Projekt ist. Jede Figur ist ein parametrischer Aufbau aus Ebenen:

1. Bodenschatten und Umgebungslicht
2. hintere Gliedmaßen, Schwanz, hinterer Flügel
3. Körper, Hals, Kopf mit formbaren Pfaden
4. Oberfläche: Haut, Flaum, Konturfedern, Fell oder Schuppen mit eigener Deckkraft
5. Zeichnung und Farbe
6. Gesicht: Augen, Lider, Schnabel oder Maul
7. vorderer Flügel, Gliedmaßen, Kamm, Haube oder Helm
8. Zustand: Schmutz, Wassertropfen, alte Haut, matter Glanz
9. Licht: Kantenlicht, Augenreflex, feine Partikel

Flaum, Federn und Schuppen entstehen aus festen, per Seed verteilten Strukturen. Sie dürfen nicht flimmern. Aufwendige statische Ebenen werden zwischengespeichert; nur bewegte Teile werden je Bild neu gezeichnet.

| Alternative | Bewertung |
|---|---|
| SVG | Für Vorschaubilder und Listen geeignet; für feine Oberflächen in Vollbild zu teuer |
| Sprite-Sheets | Harte Phasenwechsel, viel Speicher; nicht verwenden |
| Lottie | Neue Abhängigkeit, schlecht für stetige Parameter; nicht verwenden |
| Rive | In den Projektregeln genannt, aber nicht installiert; sinnvoll nur mit professionell erstellten `.riv`-Dateien. Schnittstelle so bauen, dass es später möglich ist |

Vor der Serienproduktion entsteht ein **Qualitätsprototyp mit dem Seidenhuhn**, alle sechs Zustände. Erst wenn er visuell und technisch überzeugt, folgen weitere Arten. Reicht Skia nicht aus, wird Rive mit Bastian neu entschieden, statt die Qualität zu senken.

### 5.3 Bewegung

- Jede Figur hat Atmen, Blinzeln, Blickrichtung, eine Ruhepose und mindestens drei artspezifische Eigenheiten (etwa Scharren, Züngeln, Kopfkreisen).
- Eigenheiten erscheinen zufällig verteilt alle 6–18 s, dazwischen herrscht Ruhe.
- Reaktionen: neugierig, hungrig, satt, zufrieden, müde, friert, schmutzig, geschwächt. Zustände müssen auch ohne Farbe erkennbar sein.
- Endlosschleifen in Views nur über `useNativeLoop`. Endlose Reanimated-Style-Schleifen sind verboten, weil sie den React-Baum dauerhaft neu committen. Skia-Animationen laufen ohne React-Updates und pausieren bei Unschärfe, Hintergrund und Bewegungsreduktion.

### 5.4 Umgebung

Vier Grundszenen mit artspezifischer Ausstattung: **Stall und Wiese**, **Horst und Wald**, **Wasser und Ufer**, **Terrarium**. Dazu eine Eislandschaft für den Pinguin und ein Bau mit Bachzugang für das Schnabeltier. Tageslicht folgt der Gerätezeit. Mit dem Tier verändert sich auch der Raum: erst Wärmelampe und Nest, später Auslauf, Äste, Becken oder Landschaft.

### 5.5 Qualitätsprüfung je Art

- Alle sechs Zustände sind ohne Beschriftung unterscheidbar und als Art erkennbar.
- Übergänge haben bei 0–100 % in Schritten von 1 % keine Sprünge, Lücken oder Überschneidungen.
- Hell- und Dunkelmodus, kleines und großes iPhone geprüft; Vergleich mit mindestens drei echten Referenzbildern.
- 60 Bilder pro Sekunde auf dem ältesten unterstützten Testgerät, kein Anstieg der CPU-Last im Leerlauf gegenüber dem Nest.
- Bastian gibt den Seidenhuhn-Prototyp frei; danach jede Artengruppe.

### 5.6 Entwicklungsphasen aller 20 Arten

Die Tage sind Alter bei planmäßigem Wachstum. „0“ ist der Schlupf.

**Geschlecht (Standard):** Beim Schlupf wird es per Seed festgelegt, soweit es sichtbar ist, und erst im passenden Alter offenbart. Beide Ausprägungen brauchen eine eigene Erwachsenenfigur. So entsteht „Küken → Junghahn → Hahn“ oder „Küken → Junghenne → Henne“.

#### Vögel

**Seidenhuhn: 126 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Runder Flaumball, noch ohne typisches Seidengefieder, kurze Flügelstummel |
| 20 / 25 | Erste Federn an Flügeln, längere Beine, lückiger „Teenager“-Look |
| 40 / 50 | Voll befiedert (real etwa 5–6 Wochen), kleine Haube, Fußfedern |
| 60 / 76 | Seidig fallendes Gefieder; Hahn bekommt spitze Halsfedern, Henne runde Haube |
| 80 / 101 | Junghahn mit aufrechter Haltung und ersten Krähversuchen, Junghenne kompakt und rund |
| 100 / 126 | Hahn mit nach hinten fallender Haube oder Henne mit Pompon; der dunkle Kamm des Hahns reift danach noch weiter |

**Japanwachtel: 49 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Winzig, gelb-braun gestreifter Flaum |
| 20 / 10 | Flügelfedern, schnelle Trippelschritte |
| 40 / 20 | Überwiegend befiedert, einzelne Flaumstellen |
| 60 / 29 | Voll befiedert (real 3–4 Wochen), Tarnzeichnung |
| 80 / 39 | Brust zeigt Geschlecht: rostfarben oder gesprenkelt |
| 100 / 49 | Runde, erwachsene Wachtel; reif mit etwa 6–8 Wochen |

**Wanderfalke: 365 Tage** (Zwischenpunkte: Augen offen Tag 5, dichter Zweitflaum Tag 10, erste Brustfedern Tag 21, Flug etwa Tag 40)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Weißer, dünner Flaum, Augen fast geschlossen |
| 20 / 73 | Flügger Jungfalke, braun mit längsgestreifter Brust |
| 40 / 146 | Schlanke Flügel, sicherer Stand, Beuteflugspiele |
| 60 / 219 | Kräftige Brust, markanter Bartstreif, noch braun |
| 80 / 292 | Einzelne schiefergraue Federn |
| 100 / 365 | Übergang zum grauen Rücken und quergebänderter Brust; Mauser kann danach enden |

**Schleiereule: 300 Tage** (Zwischenpunkte: Augen Tag 10–12, dichter Flaum Woche 3, Gesichtsschleier Woche 5, Flug Tag 50–60)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Fast nackt, blind, dünner weißer Flaum |
| 20 / 60 | Herzgesicht, fast fertiges Gefieder, erste Flüge |
| 40 / 120 | Selbstständig, elegante lange Beine, letzte Flaumreste fort |
| 60 / 180 | Geräuschloser Gleitflug, klarer Schleier |
| 80 / 240 | Volle Goldzeichnung und ruhige Haltung |
| 100 / 300 | Erwachsene Schleiereule; feine Gefiederwechsel laufen noch weiter |

**Schnee-Eule: 730 Tage** (Zwischenpunkte: grauer Flaum Tag 8–14, Augen Tag 9–11, zu Fuß unterwegs um Tag 21, Flug Tag 44–55)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Reinweißer Flaum, geschlossene Augen |
| 20 / 146 | Flugfähig, weiß mit dichter dunkler Bänderung |
| 40 / 292 | Kräftiger Körper, dichte Fußfedern |
| 60 / 438 | Nach der Mauser etwas heller, Geschlechtsunterschied sichtbar |
| 80 / 584 | Männchen deutlich weißer, Weibchen weiterhin gebändert |
| 100 / 730 | Großes, fast erwachsenes Tier; das endgültige Kleid kommt real mit 3–4 Jahren oder später |

**Mandarinente: 180 Tage** (Zwischenpunkte: erste Federn ab Woche 2, Schwingen Woche 3–4, Flug um Woche 7)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Braun-gelbes Küken mit Augenstreif, sofort mobil |
| 20 / 36 | Schwingen wachsen, Flaum am Rücken |
| 40 / 72 | Graubraunes Jugendkleid, weißer Augenring |
| 60 / 108 | Erpel zeigt Schnabelfarbe und erste bunte Federn [A] |
| 80 / 144 | Kragen und orange „Segel“ entstehen beim Erpel; Ente bleibt fein graubraun [A] |
| 100 / 180 | Prachtvoller Erpel oder elegante graue Ente |

**Stockente: 365 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Gelbes Küken mit dunkler Kappe und Augenstreif |
| 20 / 73 | Flügge (real nach 50–60 Tagen), braunes Jugendkleid |
| 40 / 146 | Kräftiger, blauer Flügelspiegel deutlich |
| 60 / 219 | Erpel mit ersten grünen Kopffedern, Ente braun |
| 80 / 292 | Prachtkleid nahezu vollständig (real 6–10 Monate) |
| 100 / 365 | Erpel mit grünem Kopf und Ringel im Schwanz oder braun gezeichnete Ente |

**Wanderdrossel: 90 Tage** (Zwischenpunkte: Augen Tag 5, Federhüllen Tag 6, Ausflug etwa Tag 13)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Nackter Nestling mit Flaumbüscheln und orangem Sperrrachen |
| 20 / 18 | Kurzschwänziger Ästling mit gefleckter Brust |
| 40 / 36 | Selbstständig, sucht am Boden Nahrung |
| 60 / 54 | Längerer Schwanz, Flecken auf der Brust |
| 80 / 72 | Orange Federn verdrängen die Flecken |
| 100 / 90 | Orange Brust, dunkler Kopf |

**Kaiserpinguin: 150 Tage bis selbstständig**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Dünner silbergrauer Flaum, schwarze Kopfkappe, sitzt auf Elternfüßen |
| 20 / 30 | Dichterer Flaum, schaut aus der Bruttasche |
| 40 / 60 | Eigene Wärmeregulation (real etwa Tag 50), Kindergarten mit Artgenossen |
| 60 / 90 | Großer, birnenförmiger Flaumkörper, watschelt sicher |
| 80 / 120 | Mauser: glatte dunkle und weiße Federn zwischen Flauminseln |
| 100 / 150 | Schlanker Jungvogel mit heller Wangenzeichnung, bereit fürs Meer; nicht als erwachsen bezeichnen |

**Strauß: 912 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Stacheliger, gemusterter Flaum, kräftige Beine |
| 20 / 182 | Etwa halbe Erwachsenengröße, langer Hals, graubraunes Gefieder |
| 40 / 365 | Erwachsene Höhe, noch schmal |
| 60 / 547 | Fast volles Gewicht (real etwa 18 Monate), muskulöse Beine |
| 80 / 730 | Hahn wird schwarz-weiß, Henne bleibt graubraun |
| 100 / 912 | Voll ausgeprägter Hahn oder Henne |

**Emu: 540 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Creme-brauner Flaum mit klaren Längsstreifen |
| 20 / 108 | Streifen nahezu fort (real etwa drei Monate), dunkler Junglook |
| 40 / 216 | Lange Beine, zottiges Gefieder |
| 60 / 324 | Annähernd Erwachsenenhöhe, dunkler Kopf |
| 80 / 432 | Blaue Haut am Hals wird sichtbar [A] |
| 100 / 540 | Massiger Emu mit geteiltem, zottigem Federkleid |

#### Reptilien

Kein Geschlecht anzeigen, wenn es optisch nicht sicher erkennbar ist. Jede Häutung ist ein ruhiges Schauspiel: matter Ton, alte Haut löst sich, danach frische Farben.

**Leopardgecko: 330 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Schwarze und gelbe Bänder, großer Kopf, schlanker Schwanz |
| 20 / 66 | Bänder beginnen aufzubrechen |
| 40 / 132 | Erste Punkte, kräftigerer Schwanz |
| 60 / 198 | Bandreste und viele Punkte |
| 80 / 264 | Leopardenmuster, dicker Fettspeicher im Schwanz |
| 100 / 330 | Voll gepunktet, kräftiger Körper |

**Bartagame: 548 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Zierlich, großer Kopf, klares Streifenmuster |
| 20 / 110 | Längerer Körper, weiche Seitenstacheln |
| 40 / 219 | Kräftige Beine, kleiner Bart |
| 60 / 329 | Breiter Dreieckskopf, Armwinken und Kopfnicken |
| 80 / 438 | Voller Bart, wärmere Farben |
| 100 / 548 | Breite, muskulöse Bartagame |

**Jemenchamäleon: 270 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Hellgrün, nur angedeuteter Helm |
| 20 / 54 | Greifschwanz und feine Seitenbänder |
| 40 / 108 | Helm wächst; Geschlechtsreife kann real mit 4–6 Monaten beginnen |
| 60 / 162 | Männchen mit hohem Helm und Streifen, Weibchen niedriger und fleckiger |
| 80 / 216 | Kräftiger Kopf, stärkere Farben |
| 100 / 270 | Voller Helm und erwachsene Zeichnung |

**Königspython: 1095 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Schlank, kontrastreich, eingerollt |
| 20 / 219 | Mehrere Häutungen, etwas kräftigere Mitte |
| 40 / 438 | Klarer Nacken und muskulöser Körper |
| 60 / 657 | Deutlich länger, warme Brauntöne |
| 80 / 876 | Breiter Körper, ruhige Bewegungen |
| 100 / 1095 | Kräftiger, erwachsener Python |

**Kornnatter: 1095 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Bleistiftdünn, graubraun mit dunklen Sätteln; erste Häutung nach etwa 7–10 Tagen |
| 20 / 219 | Rot und Orange nehmen zu |
| 40 / 438 | „Teenager“ mit noch unausgeglichener Farbe |
| 60 / 657 | Gelbtöne an Hals und Seiten |
| 80 / 876 | Leuchtende Sattelflecken, langer kräftiger Körper |
| 100 / 1095 | Ausgereifte Orange-Rot-Färbung, karierter Bauch |

**Suppenschildkröte: 365 Tage bis selbstständig**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Dunkler Panzer mit hellem Rand, große Flossen; Dottervorrat in den ersten Tagen |
| 20 / 73 | Breiterer Panzer, stabile Schwimmzüge |
| 40 / 146 | Erste braune Strahlenmuster |
| 60 / 219 | Glatter, herzförmiger Panzer, feine Gesichtsplatten |
| 80 / 292 | Kräftige Flossen, größere Tauchwege |
| 100 / 365 | Junges Meerestier von grob 20–30 cm, bereit zur Auswilderung |

**Zierschildkröte: 1095 Tage**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Münzgroß, runder Panzer, leuchtender Bauchpanzer |
| 20 / 219 | Flacherer Panzer, deutliche rote Randzeichnung |
| 40 / 438 | Neue Wachstumsringe, stärkere Beine |
| 60 / 657 | Ovaler Panzer, gelbe Kopfstreifen |
| 80 / 876 | Männchen mit langen Vorderkrallen, Weibchen größer |
| 100 / 1095 | Junges erwachsenes Tier mit glattem, sattem Panzer |

**Leistenkrokodil: 1095 Tage bis selbstständig**

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Etwa 28 cm, große Augen, gelblich mit dunklen Bändern |
| 20 / 219 | Längere Schnauze, kräftiger Schwanz |
| 40 / 438 | Breiterer Körper, deutliche Rückenplatten |
| 60 / 657 | Selbstbewusste Jagdhaltung |
| 80 / 876 | Kontrast lässt nach, massiger Kiefer |
| 100 / 1095 | Starkes Jungkrokodil; nicht als ausgewachsen bezeichnen |

#### Säugetier

**Schnabeltier: 365 Tage** (Studienangaben ab Eiablage wurden um etwa 10 Bruttage auf Alter ab Schlupf umgerechnet: Augen offen etwa Tag 77–83, Verlassen des Baus etwa Tag 118, Entwöhnung etwa Tag 122)

| % / Tag | Entwicklung und Darstellung |
|---|---|
| 0 | Winzig, nackt, blind; Nahaufnahme im warmen Bau |
| 20 / 73 | Kurzes samtiges Fell, Augen noch geschlossen |
| 40 / 146 | Volles Fell, offene Augen, Schnabel fertig, erste Schwimmgänge |
| 60 / 219 | Wasserfestes Fell, breiter Schwanz, nahezu Erwachsenengewicht |
| 80 / 292 | Geschickter Taucher, kräftige Vorderfüße |
| 100 / 365 | Erwachsene Gestalt; Fortpflanzungsreife folgt real später |

## 6. Pflege

### 6.1 Reale Fütterung und App-Rhythmus

Die unterstützten Arten sind elf Vögel, acht Reptilien und ein Säugetier. Hunde gehören nicht dazu. Reale Fütterungen, die mehrmals pro Stunde stattfinden, werden zu höchstens drei kurzen App-Besuchen pro Tag gebündelt. Eine App-Mahlzeit steht dann für mehrere echte Portionen.

| Art | Reale Gewohnheit | Futterdarstellung | App-Rhythmus |
|---|---|---|---|
| Seidenhuhn | Küken und Hennen mit frei verfügbarem Futter, Auffüllen morgens und abends | Kükenstarter, später Körner und Grünfutter | bis Tag 42: 3/Tag; danach 2/Tag |
| Japanwachtel | Futter frei verfügbar, täglich frisch | feine Krümel, Grün | bis Tag 21: 3/Tag; danach 2/Tag |
| Wanderfalke | Küken 3–5 Fütterungen täglich, bei kleinen alle 2–3 h | mundgerechte Fleischstücke | bis Tag 40: 3/Tag; bis Tag 90: 2/Tag; danach 1/Tag [A] |
| Schleiereule | Etwa 1–2,5 Beutelieferungen je Küken und Nacht; andere Quelle: 4–5 Mäuse in 24 h | neutrale Futterportion | bis Tag 60: 3/Tag; bis Tag 90: 2/Tag; danach 1/Abend |
| Schnee-Eule | Küken etwa 3–4/Tag; Erwachsene real rund 150–325 g Beute täglich | neutrale Futterportion | bis Tag 50: 3/Tag; bis Tag 100: 2/Tag; danach 1/Tag |
| Mandarinente | Küken mit frei verfügbarem Starterfutter | Entenfutter, Grün, Insekten | bis Tag 49: 3/Tag; danach 2/Tag |
| Stockente | wie oben, ab Woche 3 weniger Protein | Entenfutter, Wasserpflanzen; kein Brot | bis Tag 56: 3/Tag; danach 2/Tag |
| Wanderdrossel | Etwa 35–40 Fütterungen je Nestling und Tag; Handaufzucht alle 15–30 min bei Tageslicht | Würmer, Insekten, Beeren | bis Tag 28: 3 gebündelt/Tag; danach 2/Tag |
| Kaiserpinguin | Wildküken teils nur alle 1–2 Tage große Mahlzeiten; Handaufzucht bis fünfmal täglich | Fischbrei, später Fisch und Krill | bis Tag 50: 3/Tag; danach 1/Tag; während der Mauser jeden 2. Tag [A] |
| Strauß | Erste drei Wochen dauernd verfügbar, danach zwei kurze Mahlzeiten täglich | Starter, Luzerne, Grün | bis Tag 21: 3/Tag; danach 2/Tag |
| Emu | wie Strauß; Grünfutter täglich | Starter, Gräser, Früchte | bis Tag 84: 3/Tag; danach 2/Tag |
| Leopardgecko | bis 6 Monate täglich; danach alle 2 Tage; Erwachsene alle 2–3 Tage | Insekten mit Kalzium | 1/Tag; ab Tag 180 alle 2 Tage; ab Tag 330 alle 3 Tage |
| Bartagame | unter 1 Monat 2–3/Tag; 1–4 Monate 2/Tag; danach täglich; erwachsen alle 1–2 Tage | Insekten, zunehmend Grün | 3/Tag; ab Tag 30 2/Tag; ab Tag 120 1/Tag |
| Jemenchamäleon | jung 1–2/Tag; erwachsen alle 2–3 Tage | Insekten, etwas Grün | bis Tag 180: 2/Tag; danach alle 2 Tage |
| Königspython | jung alle 5–7 Tage; Jungtier 7–10; subadult 10–14; erwachsen 14–21 | neutrale „Futterportion“, nie lebende Beute | alle 6 Tage; ab Tag 180 alle 8; ab Tag 540 alle 12 |
| Kornnatter | jung alle 5–7 Tage; Jungtier 7–10; subadult 10–12; erwachsen 14–21 | wie Python | nach erster Häutung alle 6 Tage; ab Tag 180 alle 8; ab Tag 730 alle 12 |
| Suppenschildkröte | nach Dottervorrat meist 2–3/Tag | Pellets, Algen, feines Meeresfutter | ab Tag 6: 2/Tag |
| Zierschildkröte | jung täglich; später jeden 2. Tag oder alle 2–3 Tage | Pellets, Würmer, zunehmend Pflanzen | bis Tag 365 1/Tag; danach alle 2 Tage |
| Leistenkrokodil | Schlüpflinge täglich; später 4–5/Woche; größere Jungtiere jeden 2. Tag | neutrale Fisch- oder Fleischportion | bis Tag 90 1/Tag; danach alle 2 Tage |
| Schnabeltier | Milch: Mutter bleibt anfangs lang im Bau, später seltenere Besuche; danach wirbellose Wassertiere täglich [A] | Milch von der Hand, später Würmer und Krebschen | bis Tag 118 1/Tag [A]; danach 2/Tag [A] |

Dottervorrat: Krokodil, Schildkröten und Schlangen bekommen in den ersten Tagen keine Hungeranzeige. Die Texte erklären warum. Lebende Wirbeltiere und blutige Darstellungen sind ausgeschlossen.

### 6.2 Hygiene

„Waschen“ bedeutet je Art etwas anderes. Falsches Waschen wird nicht angeboten.

| Art | Pflegehandlung | Rhythmus |
|---|---|---|
| Seidenhuhn | Staubbad; Einstreu wechseln; Wasserbad nur bei echter Verschmutzung, danach warm trocknen | Staubbad ab Tag 21 [A] alle 2 Tage; Stall 2×/Woche |
| Japanwachtel | feines Sandbad, frische Einstreu | täglich anbieten; Stall 2×/Woche |
| Wanderfalke | flache Badeschale, Horst säubern | ab Tag 45 2×/Woche [A] |
| Schleiereule | Nistkasten säubern, optionale Badeschale | wöchentlich [A] |
| Schnee-Eule | kühles flaches Bad, Boden säubern | ab Tag 55 wöchentlich [A] |
| Mandarin- und Stockente | beaufsichtigtes, lauwarmes Schwimmen und danach wärmen; Wasserwechsel | ab Tag 7 kurz, täglich; Wasser täglich |
| Wanderdrossel | als Nestling nur Nest säubern; später Vogelbad | Nest täglich; Bad ab Tag 20 jeden 2. Tag [A] |
| Kaiserpinguin | Flaum trocken halten, Eis säubern; Wasser erst nach der Mauser | Boden täglich; Schwimmen ab 100 % |
| Strauß, Emu | Sand- oder Staubbad, Auslauf säubern; der Strauß badet auch gern in Wasser | ab Tag 21 [A] 2×/Woche |
| Leopardgecko | feuchtes Versteck bei Häutung, trockenes Gehege reinigen; nicht einsprühen | bei Häutung; wöchentlich |
| Bartagame | 5–10 min flaches, lauwarmes Bad unter Aufsicht; Wasserschale säubern | 2×/Woche; Wasser täglich |
| Jemenchamäleon | Blätter besprühen, nie das Gesicht; nicht baden | 2×/Tag; Reinigung wöchentlich |
| Königspython, Kornnatter | feuchtes Versteck bei Häutung, Haut nie abziehen; Wasser und Boden säubern | Häutung etwa alle 4–8 Wochen, jung häufiger; Wasser wöchentlich [A] |
| Suppenschildkröte | Becken säubern, Panzer nur bei Algen sanft prüfen | 3×/Woche |
| Zierschildkröte | Teilwasserwechsel; bei Algen weiche Bürste und klares Wasser, keine Seife | wöchentlich |
| Leistenkrokodil | Becken von außen reinigen, kein Körperkontakt | 3×/Woche [A] |
| Schnabeltier | Nestmaterial wechseln; nach dem Bau sauberes Wasser, Fell pflegt es selbst | wöchentlich, Wasser 2×/Woche [A] |

### 6.3 Weitere Bedürfnisse

| Gruppe | Wärme | Ruhe | Bewegung | Sozialkontakt |
|---|---|---|---|---|
| Huhn, Wachtel | etwa 35 °C in Woche 1, danach etwa 3 °C weniger je Woche bis zur Befiederung | nachts | Scharren, Auslauf | Artgenossen, sanfte Stimme |
| Enten | 30–35 °C in Woche 1, dann etwa 3 °C weniger je Woche | nach dem Schwimmen | Laufen, Wasser | Geschwistergruppe |
| Strauß, Emu | etwa 30–32 °C, später weniger; immer ein kühler Bereich | nachts | **besonders wichtig:** täglich laufen, schützt Beinentwicklung | Gruppe |
| Greifvogel, Eulen | Wärmen, bis dichter Flaum da ist | Eulen tags, Falke nachts | Flügelschlagen, später Flugspiel | wenig Menschenkontakt, Artgenossen |
| Wanderdrossel | Wärmen, bis Federn schließen | nachts | Hüpfen, Flugversuche | Stimme und Geschwister |
| Kaiserpinguin | Bruttasche bis etwa Tag 50 | Gruppenschlaf | Watscheln, später Wasser | Kindergarten |
| Gecko, Bartagame | warmer und kühler Bereich; Bartagame zusätzlich UVB | Gecko tags, Bartagame nachts | Klettern, Jagdspiel | keine zwingende Gesellschaft |
| Chamäleon | Sonnenplatz, UVB | ungestört | Klettern | **allein; Beobachten statt Anfassen** |
| Schlangen | Wärmegefälle; Python warme Seite etwa 31–33 °C | nach dem Fressen etwa 48 h nicht anfassen | Verstecke, Erkunden | Ruhe statt Kuscheln |
| Schildkröten | Wasser und UVB; Zierschildkröte braucht einen trockenen Sonnenplatz | nachts | Schwimmen | Beobachten |
| Krokodil | um 32 °C | Deckung und Ruhe | Schwimmen | Beobachten aus sicherem Abstand |
| Schnabeltier | warmer trockener Bau | dunkel, lange Schlafzeiten | ab Verlassen des Baus Tauchen | möglichst wenig Störung |

**Täglicher Umfang (Standard):** Zu jedem Zeitpunkt höchstens eine dringende Aufgabe und eine freiwillige Beschäftigung je Tier. Ein Besuch dauert 30–90 Sekunden. Warme Umgebung wird einmal passend eingestellt und bleibt stabil; sie muss nicht ständig nachgeregelt werden.

### 6.4 Zustandsmodell

Alle Werte sind intern. Die Oberfläche zeigt Sprache und Körperzeichen statt Zahlen.

- **Sättigung 0–100:** Nach einer normalen Mahlzeit 100. Sie sinkt linear und erreicht am nächsten Fütterungszeitpunkt 35. Danach sinkt sie mit gleichem Tempo auf 0.
- **Körperreserve −100 bis +100:** Ideal ist −30 bis +30.
- **Sauberkeit, Wärme, Erholung, Bewegung, Kontakt 0–100:** Nur für Bedürfnisse, die bei Art und Alter gelten. Nicht zutreffende Werte existieren nicht.
- **Wohlbefinden 0–100:** 50 % Reserve, 20 % Sauberkeit, 30 % Mittel der übrigen relevanten Bedürfnisse. Der Reserveanteil sinkt mit dem Abstand zum Idealbereich. Es steuert nur Stimmung, Pose und Statussatz, nicht das Wachstum.

| Regel | Spielwert [A] |
|---|---|
| Schonfrist | Nach Sättigung 0 noch ein Fütterungsintervall, mindestens 12 h und höchstens 5 Tage; erst dann sinkt die Reserve |
| Ausbleibendes Futter | Von 0 bis −100: Wanderdrossel und Wachtel 5 Tage, übrige Vögel und Schnabeltier 8, Echsen 18, Schildkröten und Krokodil 25, Schlangen 60 |
| Normale Versorgung | Reserve bewegt sich um 12 Punkte pro Tag Richtung 0, bei Schlangen um 4 |
| Zu frühes Füttern | Ab Sättigung über 70: Tier zögert; Reserve +8. Höchstens zwei Zusatzmahlzeiten je Intervall |
| Weitere Mahlzeiten | Tier lehnt freundlich ab, keine Wirkung |
| Leckerli | Höchstens 1/Tag, Reserve +2, passend zur Art |

### 6.5 Folgen und Erholung

| Zustand | Auslöser | Sichtbare Folge | Weg zurück |
|---|---|---|---|
| hungrig | Sättigung unter 35 | sucht Futter, ruft artgerecht | normal füttern |
| dünn | Reserve unter −30 | schmaler, ruhiger, Tempo 0,8 | 2–5 Tage normaler Rhythmus |
| geschwächt | Reserve unter −70 | matte Farben, ruht viel, Tempo 0,5 | Wärme und kleine Mahlzeiten |
| rundlich | Reserve über +30 | runder Körper, etwas träger | Rhythmus einhalten, Bewegung |
| zu schwer | Reserve über +70 | schwerfällig, Tempo 0,8 | wie oben, nie hungern lassen |
| unwohl | geschwächt seit 48 h oder Sauberkeit 0 seit 72 h | gedämpfter Glanz, Decke oder ruhige Ecke | kostenloser Pflegeplan mit drei Handlungen über 48 h |

**Artspezifische Risiken im Infotext:** Beinprobleme durch zu schnelles Wachstum und wenig Bewegung bei Laufvögeln; „Kippflügel“ bei falsch ernährten Enten; Höckerpanzer und Übergewicht bei Schildkröten; Fettleibigkeit bei Gecko, Bartagame und Schlangen; Legenot-Risiko bei überfütterten Chamäleonweibchen. Bleibende Schäden werden im Spiel nicht dargestellt.

**Schutzregeln**

- Kein Tod, kein Weglaufen, kein Verlust von Phase, Namen, Belohnung oder Erinnerungen.
- Nach 72 h ohne Besuch übernimmt die Station: Reserve fällt nicht unter −50, Tempo mindestens 0,8.
- Urlaubsmodus bis 30 Tage: Bedürfnisse ruhen im guten Zustand, Wachstum läuft mit 1,0 weiter. Zeit im Urlaub zählt nicht als eigene Pflege.
- Rückkehrtext: „Schön, dass du da bist.“ Niemals „Du hast mich vergessen“.
- Keine Diagnose und kein Haltungsratgeber für echte Tiere. In den Einstellungen steht ein kurzer Hinweis auf fachkundige Beratung. Wildtiere werden als Tiere einer Aufzuchtstation gezeigt, nicht als Haustiere.

## 7. Echtzeit

- Dieselbe geprüfte Zeitlogik wie beim Brüten verwenden (`resolveEffectiveEpoch`, `nextVerifiedEpoch`). Keine zweite Zeitquelle.
- Kein Intervall erhöht Alter oder Hunger. Zustände werden aus dem letzten Prüfpunkt und der verstrichenen Zeit berechnet.
- Die Berechnung zerlegt lange Abwesenheit an Schwellen: Hunger, Schonfrist, Stationsübernahme, Altersstufe, Krankheit und Urlaubsende. Ein Aufruf nach zehn Tagen MUSS dasselbe Ergebnis liefern wie viele kleine Aufrufe.
- Rückwärts gestellte Uhr friert ein und bestraft nicht. Die bestehenden Toleranzen gelten weiter.
- Intervalle sind verstrichene Zeit, keine lokalen Uhrzeiten. Zeitzonen und Sommerzeit verändern Hunger daher nicht. Tageslicht und Erinnerungszeiten folgen der lokalen Uhr.
- Mehrere übersprungene Phasen werden nach der Rückkehr in einer zusammengefassten Zeremonie gezeigt.

## 8. UI und UX

### 8.1 Aufzuchtansicht

- **Oben:** Name, Art, sprachliche Phase („Neugieriger Junghahn“), Menü.
- **Mitte, mindestens 60 % der nutzbaren Höhe:** Tier in seiner Umgebung, direkt berührbar.
- **Darunter:** Ein Satz zum Befinden, zum Beispiel „Pünktchen hat Appetit“.
- **Unten:** Höchstens drei Aktionen: Füttern, artspezifische Pflege, Beschäftigen oder Beobachten. Ein fälliges Bedürfnis ist hervorgehoben.
- **Nach oben wischen:** Entwicklung mit fünf Stationen, Steckbrief und Tagebuch. Keine Tabelle mit Prozentwerten.

Bei mehreren Tieren wechselt man horizontal. Die Nest-Ansicht zeigt eine kleine Leiste „In Aufzucht“; `ResidentRow` wird antippbar und zeigt die richtige Phase statt immer der erwachsenen Silhouette.

### 8.2 Aktionen

| Aktion | Bedienung | Reaktion |
|---|---|---|
| Füttern | Futter zum Tier ziehen; Alternative: Doppeltipp auf Taste | Blick folgt, Fressen, zufriedene Eigenheit; leichte Haptik je Bissen |
| Staubbad | Sand mit kreisender Geste lockern | Tier wälzt sich, Staub schimmert, Schütteln |
| Wasserbad | Wasser einlassen, sanft träufeln, danach wärmen | Tropfen, Plantschen, Aufplustern |
| Besprühen | drei Sprühstöße auf Blätter | Tropfen laufen, Chamäleon trinkt |
| Säubern | wenige verschmutzte Stellen wischen | Raum wird sichtbar frisch |
| Wärmen | Regler in den angenehmen Bereich | Tier rückt näher oder entspannt sich |
| Bewegen | Ziel oder Leckerli führen | Laufen, Klettern, Schwimmen oder Flugversuch |
| Beobachten | 5–10 s ruhig schauen | seltene Eigenheit, Eintrag im Tagebuch |

Jede Geste braucht eine gleichwertige Taste. Aktionen reagieren innerhalb von 100 ms und dauern höchstens 6 s; Wiederholungen dürfen nach 1 s abgekürzt werden. Bereits satte Tiere warnen vor dem Zusatzfutter durch Körpersprache.

### 8.3 Spaß und gesundes Engagement

- **Kleine Überraschungen:** höchstens eine seltene Eigenheit pro Tag; sie lässt sich nicht verpassen, sondern kommt später wieder.
- **Persönlichkeit:** Das vorhandene Temperament beeinflusst Lieblingsbeschäftigung, Wartepose und Reaktionen, nicht den Pflegeaufwand.
- **Vorfreude:** „Bald wachsen die ersten Federn“ statt Countdown.
- **Erinnerungen:** Beim Phasenwechsel entsteht automatisch ein Bild für das lokale Entwicklungsalbum. Vergleich „damals und heute“ per Schieberegler.
- **Vertrauen:** Regelmäßige Fürsorge schaltet neue Interaktionen frei. Vertrauen sinkt durch Pausen nicht.
- **Jede Phase bringt Neues:** mindestens eine Bewegung, eine Reaktion und ein Umgebungsdetail.

Erfolg wird an Freude und freiwilliger Rückkehr gemessen, nicht an maximaler Bildschirmzeit. Ohne gesonderte Entscheidung wird keine Analytik ergänzt.

### 8.4 Phasenwechsel

Beim nächsten Öffnen: 3–5 s Zeremonie, sanfter Lichtbogen, fließende Verwandlung, neuer Ruf, eine Zeile zum echten Entwicklungsschritt. Danach „Weiter“ oder „Album ansehen“. Sie wird bei jedem Tier gezeigt, gilt aber **nicht als Belohnung**.

### 8.5 Ton

Neue Klänge: `first_breath`, `feed_soft`, `feed_crunch`, `water_splash`, `dust_ruffle`, `litter_sweep`, `phase_bloom`, `keepsake_form`, `rearing_complete` sowie je Art ein junger und ein erwachsener Ruf. Rufe klingen natürlich und nicht schrill, höchstens 1,5 s. Herkunft und Lizenz jeder Datei dokumentieren. Stummschaltung und bestehende Einstellungen gelten.

### 8.6 Barrierefreiheit

Dynamische Schrift, Kontrast, mindestens 44 × 44 Punkte, VoiceOver-Aktionen und reduzierte Bewegung sind Pflicht. Zustände werden immer zusätzlich als Text vermittelt. Töne haben eine sichtbare Entsprechung.

## 9. Erfolge und Belohnungen

### 9.1 Feste Regel: pro Art nur einmal

> **Jede der beiden Belohnungen wird pro Tierart genau einmal vergeben, nämlich beim allerersten erfolgreichen Abschluss: einmal für das vollständige Ausbrüten und einmal für die vollständige Aufzucht. Weitere Tiere derselben Art lösen keine erneute Belohnung, keine Belohnungsansicht und keinen Ersatzbonus aus.**

- Der eindeutige Schlüssel besteht aus Belohnungsart und `speciesId`, nicht aus Ei, Tier oder Name.
- Löschen des Tiers, Umbenennen, Neuinstallation der Ansicht oder ein zweites Tier setzen ihn nicht zurück.
- Zwei gleichzeitig fertige Tiere derselben Art ergeben eine Belohnung für das früher abgeschlossene Tier. Bei gleichem Zeitpunkt entscheidet die kleinere ID.
- Bei Wiederholungen bleiben Schlupfszene, Phasenwechsel und eine kurze Abschlussszene erhalten, weil sie zur Geschichte des Tiers gehören. Sie verteilen nichts.

### 9.2 Belohnung 1: „Zum ersten Mal geschlüpft“

- **Auslöser:** Erstes archiviertes, gesund geschlüpftes Tier der Art. Ein unterkühltes oder abgebrochenes Ei zählt nicht.
- **Belohnung:** **Schalenandenken** in Form und Farbe des echten Arteneis für die neue Vitrine im Refugium, dazu die **Aufzuchtakte** der Art mit Vorschau der ersten Phase. Spätere Phasen bleiben eine Überraschung.
- **Inszenierung:** Zwischen Namensgebung und Aufzucht fügen sich in 2,5 s einige Schalenstücke golden zusammen. Titel: „Dein erstes Seidenhuhn ist geschlüpft“. Danach „Aufzucht beginnen“.
- **Bedeutung:** Klarer Zwischenerfolg und Einladung in die nächste Phase; keine neue Tierart und kein spielerischer Vorteil.

### 9.3 Belohnung 2: „Großgezogen“

- **Auslöser:** `progress` erreicht 1, das Tier ist nicht geschwächt oder unwohl und mindestens drei der fünf Phasen wurden überwiegend in eigener Pflege verbracht.
- **Falls das Tier noch Erholung braucht:** Der Abschluss wartet, bis der Pflegeplan beendet ist. Nichts geht verloren.
- **Falls zu wenig eigene Pflege vorliegt:** Das Tier wird trotzdem erwachsen, aber ohne Belohnung. Die Art bleibt offen, ein späteres Tier kann sie verdienen. Dies wird beim Abgeben an die Station vorher erklärt.
- **Feste Belohnungen:**
  1. **Meisterporträt:** animiertes Porträt der fertigen Figur im goldenen Naturrahmen.
  2. **Lebensraum-Diorama:** eine artspezifische Szene, in der das Tier im Refugium lebt.
- **Wahlgeschenk:** ein Stück **Nestschmuck** aus einem gemeinsamen Vorrat von 20 Teilen, etwa Moosrand, Glasperlen, Farn, Federkranz oder Laterne. Es ist kosmetisch und in jedem Nest nutzbar. Da es 20 Arten gibt, lässt sich der Vorrat vollständig sammeln.
- **Inszenierung:** 6–8 s Rückblick vom Ei bis heute, großer Auftritt in neuer Umgebung, danach die Wahl wie beim Bindungsgeschenk. Titel: „Du hast Pünktchen großgezogen“; bei Pinguin, Suppenschildkröte und Krokodil „Pünktchen ist bereit für die weite Welt“.

### 9.4 Übergreifende Aufzuchtziele

Sie zählen **verschiedene Arten mit verdienter Aufzucht-Belohnung**, nie einzelne Tiere. Auch jedes Ziel wird nur einmal erreicht.

| Ziel | Bedingung | Belohnung |
|---|---|---|
| Erste Aufzucht | 1 Art | Vitrinenlicht „Morgensonne“ |
| Erfahrene Hand | 3 Arten | Refugiumsstimmung „Goldener Abend“ |
| Vielfalt | je 2 Vogel- und Reptilienarten | Refugiumsstimmung „Sommerregen“ |
| Meisterstation | 10 Arten | Refugiumsstimmung „Sternennacht“ |

Alle Ziele sind ohne Kauf erreichbar: 16 Arten gehören nicht zur bezahlten Reserve.

### 9.5 Einordnung in die vorhandene Architektur

| Bestehend | Rolle | Änderung |
|---|---|---|
| `bondReward.ts`, `bondGifts` | Ein freigeschaltetes Tier für fünf Sterne an einem Ei | unverändert; anderer Auslöser und andere Gabe |
| `keeperRewards.ts` | Nester und Arten für Schlupfzahlen | unverändert |
| `BondRewardCelebration` | Verzögerung, Pip, Auswahl, Bestätigung | gemeinsame Hülle und Auswahlraster extrahieren; Verhalten bleibt gleich |
| `useCollectionStore` | Archiv und Geschenke | neues, getrenntes Belohnungsbuch `speciesRewards` |
| `SanctuaryGalleryScreen` | Meilensteinpfad und Bewohner | Vitrine, Aufzuchtziele, Diorama |

Neue reine Domain-Datei `src/domain/speciesRewards.ts`, nach dem Muster von `bondReward.ts`: ausstehende Belohnung finden, Berechtigung prüfen, verfügbaren Nestschmuck ermitteln, Ziele ableiten. Sie kennt weder React noch Speicher.

**`SpeciesReward` (Spezifikation)**

| Feld | Bedeutung |
|---|---|
| `kind` | `species_hatched` oder `species_reared` |
| `speciesId` | gültige Art |
| `specimenId` | auslösendes Tier |
| `earnedAtEpoch` | geprüfter Zeitpunkt |
| `decorationId` | gewählter Nestschmuck; `null` bei Schlupf oder erschöpftem Vorrat |
| `source` | `earned` oder `migrated` |

Vergabe MUSS wiederholbar sicher sein: Vor dem Schreiben wird `kind + speciesId` geprüft; der Sanitizer entfernt Dubletten und behält den ältesten gültigen Eintrag. Ausstehend bleibt, was berechtigt, aber nicht eingetragen ist. Nach einem Absturz erscheint die Feier deshalb erneut, bis sie bestätigt wurde, ohne doppelt zu vergeben. `removeSpecimen` und `clearCollection` verändern `speciesRewards` nicht.

**Reihenfolge bei mehreren Ereignissen:** laufende Schlupfszene → Schlupf-Belohnung → Keeper-Meilenstein → Phasenwechsel → Aufzuchtabschluss → Aufzucht-Belohnung → Bindungsgeschenk. Höchstens eine Vollbildfeier je App-Besuch; der Rest wartet auf den nächsten ruhigen Moment. Ausnahme: Die Schlupf-Belohnung gehört zum Schlupfablauf, und Abschluss plus Aufzucht-Belohnung bilden eine Feier.

**Bestand:** Für bereits archivierte Arten wird das Schalenandenken einmal still mit `source: migrated` ergänzt. Die Aufzucht-Belohnung wird nicht rückwirkend vergeben, kann aber mit einem berechtigten Tier verdient werden.

Belohnungen sind nicht käuflich, laufen nicht ab und enthalten keine Reserve-Tierart.

### 9.6 Monetarisierung und Belohnungen

**Grundsatz:** Belohnungen erzählen, was der Nutzer geschafft hat. Käufe erweitern Auswahl, Platz und Gestaltung. Keines ersetzt das andere.

**Aktuelle Preisstruktur in Code und Store-Entwurf:** „Refugium für immer“ **9,99 €**, Pinguin, Schnabeltier, Krokodil und Strauß je **2,99 €**, alles Einmalkäufe. Bastians Auftrag für diesen Abschnitt nennt 12,99 €. Dieser Betrag stammt aus dem Stand vor v1.0.14. Standard bleibt 9,99 €, bis Bastian eine Erhöhung ausdrücklich beschließt. Die App zeigt immer den Preis aus dem Store.

**Schutz des Bezahlmodells**

| Kaufinhalt | Feste Grenze für Belohnungen |
|---|---|
| Vier Reserve-Tierarten | Nie als Belohnung, Auswahl, Leihgabe oder Testversion vergeben |
| Drittes Nest | Nie durch Aufzucht freischalten; das zweite Nest bleibt wie heute verdient |
| „Refugium für immer“ | Keine Gutscheine, Teilrabatte oder zeitweise Freischaltung |
| Unbegrenzter Journal-Export | Album in der App ist kostenlos; der bestehende Export wird dadurch nicht umgangen |
| Exklusive Gestaltung aus dem Kauf | Nicht zugleich im kostenlosen Nestschmuck oder bei Aufzuchtzielen anbieten |

Wer eine Reserve-Art besitzt, erhält für sie die vollständige Aufzucht und beide normalen Belohnungen. Es gibt keinen zweiten Kauf für dasselbe Tier.

**Immer kostenlos für verfügbare Arten:** alle sechs Entwicklungszustände in höchster Qualität, Schlupf, Pflege, Heilung, Phasenwechsel, Abschluss, Meisterporträt, Grund-Diorama und Barrierefreiheit. Eine schlechtere Gratis-Animation oder eine verkaufte Entwicklungsphase würde den Kern blockieren und ist ausgeschlossen.

**Geprüfte Upsell-Möglichkeiten**

| Idee | Bewertung | Empfehlung |
|---|---|---|
| **Naturfilm:** filmischer Rückblick vom Ei bis heute mit Kamerafahrten und Musik, als Video teilbar | Hoher emotionaler Wert, Kern bleibt vollständig | In „Refugium für immer“ aufnehmen; einfacher Rückblick in der App bleibt kostenlos |
| **Lichtstimmungen für Dioramen:** Polarlicht, Nebelmorgen, Glühwürmchen | Schön und rein kosmetisch | Drei exklusive Stimmungen in „Refugium für immer“ |
| Alternative Kamerawinkel und Zeitlupe beim Schlupf | Passt als erneutes Ansehen, nicht im ersten Erlebnis | Später als Teil des Naturfilms |
| Einmaliges Gestaltungspaket für etwa 2,99 € | Zusätzliche Produktpflege, kann den Hauptkauf verwässern | Zum Start nicht; erst bei nachgewiesener Nachfrage |
| Schnelleres Wachstum, Futter, Heilung, mehr Schutz | Verkauft Druck und zerstört Echtzeit | Nie |
| Exklusive Phasen oder schönere Tiere | Entwertet das Kernversprechen | Nie |

**Standard:** Naturfilm und drei Lichtstimmungen erweitern „Refugium für immer“, ohne neues Produkt und ohne Abo. Frühere Käufer erhalten sie automatisch. Der Hauptkauf bekommt dadurch auch für Nutzer einen Grund, die keine weiteren Nester oder Tiere brauchen.

**Platzierung:** Hinweise erscheinen nur in Vitrine, Diorama-Auswahl, Albumexport und auf der bestehenden Kaufseite. Nie während Schlupf, Pflege, Unwohlsein, Phasenwechsel oder Belohnung und nie in einer Benachrichtigung. Höchstens ein ruhiger Hinweis nach der ersten abgeschlossenen Aufzucht; nach Ablehnen nicht wiederholen.

**Technik:** Der bestehende Anspruch `sanctuary_pro` genügt. `speciesRewards.ts` darf keine Kaufdaten lesen; die Gestaltungsauswahl führt beide Quellen erst in der Oberfläche zusammen. Kauf und Wiederherstellung dürfen `speciesRewards` nicht verändern. Store-Texte und Bildschirmfotos erst mit dem fertigen Umfang anpassen; Änderungen in App Store Connect bleiben bei Bastian.

**Zusätzliche Tests:** Keine Belohnung schaltet Reserve-Art oder drittes Nest frei. Pflege und Phasen sind mit und ohne Kauf gleich. Wiederherstellung schaltet Extras frei, ohne Belohnungen zu verdoppeln. Bei fehlender Kaufverbindung bleibt die gesamte Aufzucht nutzbar.

## 10. Technische Architektur

### 10.1 Neue Dateien

| Pfad | Aufgabe |
|---|---|
| `src/domain/rearing/types.ts` | Zustände, Aktionen, Artenprofil |
| `src/domain/rearing/rearingEngine.ts` | zeitliche Fortschreibung und Snapshot |
| `src/domain/rearing/careRules.ts` | Fälligkeit, Wirkung, Ablehnung |
| `src/domain/rearing/phases.ts` | Phasen und Stützpunkte |
| `src/domain/speciesRewards.ts` | Belohnungsregeln |
| `src/data/rearing/{birds,reptiles,mammals,index}.ts` | vollständige Profile aller Arten |
| `src/data/nestDecorations.ts` | 20 Schmuckstücke |
| `src/store/createRearingStore.ts`, `useRearingStore.ts` | Speicher nach Muster des Pet-Stores |
| `src/hooks/useRearingAnimal.ts`, `useRearingCare.ts` | Snapshot und Aktionen |
| `src/app/rearing/[specimenId].tsx`, `src/screens/RearingScreen.tsx` | Route und Ansicht |
| `src/components/rearing/` | Szene, Aktionen, Entwicklung, Album, Phasenfeier |
| `src/components/rearing/figures/` | gemeinsamer Figurenaufbau und eine Datei je Art |
| `src/components/rewards/` | gemeinsame Feierhülle, Vitrine, Nestschmuck |

### 10.2 Zu ändern

`HatchingCeremony`, `NestScreen`, `SanctuaryGalleryScreen`, `JournalScreen`, `NestCradle`, `BondRewardCelebration`, `useCollectionStore`, `storage.ts`, `soundCues.ts`, `audio.ts`, Benachrichtigungen, `widgetBridge.ts` samt Swift-Ziel, Artenprofil der Suppenschildkröte und alle drei Sprachdateien. `HatchlingContainer` und `HatchlingFigure` nach der Umstellung entfernen, falls ungenutzt.

### 10.3 `RearingRecord`

| Feld | Bedeutung |
|---|---|
| `specimenId`, `speciesId` | Verknüpfung zum Archiv, eindeutig |
| `hatchEpoch`, `startedEpoch` | echter Schlupf und Beginn der Aufzucht |
| `lastVerifiedEpoch`, `settledEpoch` | Uhrschutz und letzter Rechenstand |
| `seed`, `sex` | stabile Details; Geschlecht darf unbekannt sein |
| `growthDays` | biologischer Fortschritt |
| `satiety`, `reserve`, `needs` | letzter berechneter Zustand |
| `lastCare` | letzte Ausführung je Aktion |
| `careLog` | höchstens 60 neueste Ereignisse |
| `phaseStats` | eigene Pflegezeit, Stationszeit, Urlaub je Phase |
| `seenPhase` | zuletzt gefeierte Phase |
| `careMode` | `self`, `station` oder `vacation` |
| `vacationUntilEpoch` | optional, höchstens 30 Tage |
| `recoveryPlan` | optionaler Pflegeplan |
| `completedEpoch` | erster Abschluss |

`RearingProfile` enthält `rearingDays`, Abschlussart, Gewichtsstützpunkte, visuelle Stützpunkte, Fütterungsstufen, erlaubte Futterarten, Hygieneregeln, Bedürfnisse, Hungerdauer, Ruhezeit, Szene, Klänge, Geschlechtsmerkmale und Quellen-IDs. Alle 20 Arten müssen zur Kompilierzeit abgedeckt sein.

`RearingSnapshot` ist abgeleitet und wird nie gespeichert: Alter, Phase, Fortschritt, Gewicht, Bedürfnisse, Befinden, nächste sinnvolle Aktion und Parameter der Figur.

### 10.4 Speicher und Übergang

- Eigene MMKV-Instanz, eigener Schlüssel `hatchpal.rearing-store`, Version 1. Ungültige Einträge einzeln verwerfen, nie den ganzen Bestand.
- Reihenfolge beim Schlupf: archivieren → Aufzucht mit der zurückgegebenen Specimen-ID anlegen → Pet entfernen → navigieren. Anlegen ist idempotent.
- Beim Start fehlende Datensätze für Tiere ab Einführung des Features reparieren. Verwaiste Datensätze entfernen.
- **Bestehende Bewohner:** Ist das reale Alter mindestens `rearingDays`, gelten sie als großgezogen, ohne Zeremonie und Belohnung. Jüngere bleiben bei der Station und bieten „Selbst weiter aufziehen“ an. Sie starten in gutem Zustand, ohne rückwirkende Vernachlässigung. Die Drei-Phasen-Regel gilt auch für sie; fehlen weniger als drei Phasen, erklärt die App, dass dieses Tier die Belohnung nicht mehr auslösen kann.
- Keine personenbezogenen Daten. Album und Pflegeverlauf bleiben auf dem Gerät. Datenschutzentwurf entsprechend ergänzen.

## 11. Benachrichtigungen und Widget

- Opt-in für Pflegeerinnerungen beim ersten sinnvollen Bedürfnis, nicht während des Schlupfs.
- Höchstens zwei gebündelte Pflegeerinnerungen am Tag für alle Tiere zusammen; Standardruhe 21–8 Uhr, einstellbar. Phasenwechsel höchstens einmal täglich.
- Nur lokale Planung und nur die nächsten sieben Tage. Das iOS-Limit für ausstehende Meldungen berücksichtigen; Brut-Meilensteine haben Vorrang.
- Ton: „Pünktchen freut sich auf das Abendessen“. Keine Drohung.
- Widget: neue Phase `rearing` mit Tier, Name und ruhigem Statussatz. Keine kritischen roten Warnungen. Wenn ein Ei schlupfreif ist, hat es Vorrang.

## 12. Sprache

Alle sichtbaren und vorgelesenen Texte in Deutsch, Englisch und Spanisch. Schlüsselbereiche: `rearing.*`, `rearing.phase.*`, `rearing.care.*`, `speciesReward.*`, `decoration.*`. Keine zusammengesetzten Sätze, die Grammatik oder Geschlecht erraten. Artnamen kommen aus `localizedSpecies`. Je Art werden sechs Phasentexte, Pflegehinweise und ein kurzer Faktentext benötigt.

## 13. Umsetzungsreihenfolge

1. **Vorbereitung:** Projektregeln und Expo-Dokumentation für SDK 57 lesen; Entscheidungen aus Abschnitt 15 prüfen.
2. **Fundament:** Typen, Engine, Profile, Store, Migration und Tests; noch keine sichtbare Änderung.
3. **Qualitätsprototyp:** Seidenhuhn mit Schlupf, sechs Zuständen, Füttern, Staubbad und Ton. **Freigabe durch Bastian.**
4. **Kernansicht:** alle Aktionen, Folgen, Phasenfeier, Album und Barrierefreiheit.
5. **Belohnungen:** Belohnungsbuch, Vitrine, Feiern, Nestschmuck, Ziele.
6. **Arten:** Huhn und Wachtel → Enten → Greifvögel und Eulen → Drossel → Laufvögel und Pinguin → Echsen → Schlangen → Schildkröten und Krokodil → Schnabeltier. Nach jeder Gruppe Prüfung aus 5.5.
7. **Umgebung:** Refugium, Journal, Benachrichtigungen, Widget, Sprachen.
8. **Abschluss:** Migrationstest mit v1.0.14-Daten, Leistung, visuelle Abnahme, vollständige Tests.

Das Feature bleibt hinter einem lokalen Schalter, bis alle 20 Arten fertig sind. Keine Art darf mit Platzhalter veröffentlicht werden. Commits, Tags und Push folgen den Nutzerregeln; nichts wird ohne Auftrag an Apple übermittelt.

## 14. Tests und Abnahme

**Automatisch**

- Jede Art hat ein vollständiges Profil; Schwellen und Fütterungsstufen sind lückenlos.
- Ein großer Zeitsprung entspricht vielen kleinen Schritten, auch über Schwellen hinweg.
- Zurückgestellte Uhr, Zeitzone, Sommerzeit, 1 Tag, 30 Tage und 3 Jahre Abwesenheit.
- Hunger, Überfütterung, Ablehnung, Erholung, 15-%-Grenze, Station und Urlaub.
- Wachstum ist nie schneller als das echte Alter und eine Phase geht nie verloren.
- Archiv, zweites Nest und Keeper-Meilensteine bleiben unverändert.
- Belohnung einmal pro Art: zweites Tier, gleichzeitiger Abschluss, Löschen, Neustart, Absturz vor Bestätigung, beschädigte und doppelte Einträge.
- Bindungsgeschenk funktioniert wie zuvor und vergibt keine Reserve-Tiere.
- Migration aus v1.0.14, beschädigter Speicher und unterbrochener Schlupf.
- Alle Texte existieren in drei Sprachen; Domain-Code bleibt rein.

**Manuell**

- Schlupf jeder Art mit normaler und reduzierter Bewegung; nahtloser Übergang ohne Bildsprung.
- Alle 120 Hauptzustände (20 Arten × 6), geschlechtsspezifische Endfiguren sowie dünn, rundlich, schmutzig und unwohl.
- Bedienung mit VoiceOver und größter Schrift, kleines und großes Gerät, hell und dunkel.
- Ein Entwickler-Vorschaumodus darf Alter und Zustand frei wählen, verändert aber keine echten Daten und fehlt im Release-Build.

**Fertig ist das Feature, wenn**

1. alle automatischen Prüfungen und TypeScript fehlerfrei sind,
2. ein geschlüpftes Tier vollständig offline bis zum Abschluss aufgezogen werden kann,
3. jede Art die Qualitätsprüfung bestanden hat,
4. beide Belohnungen nachweislich nur einmal pro Art erscheinen,
5. Vernachlässigung immer erholbar ist und
6. Bastian Prototyp und Endfassung visuell freigegeben hat.

## 15. Entscheidungen für Bastian

Ohne Antwort gelten die Standards.

| Frage | Standard |
|---|---|
| Lange Aufzucht | höchstens drei Jahre; Pinguin, Suppenschildkröte und Krokodil enden bei „selbstständig“ |
| Geschlecht | zufällig, erst im passenden Alter sichtbar; zwei Erwachsenenfiguren, wo nötig |
| Gleichzeitige Pflege | drei Tiere, weitere bei der Station |
| Eigene Pflege für die Aufzucht-Belohnung | drei von fünf Phasen |
| Bestehende Bewohner | freiwillig fortsetzen, keine rückwirkende Aufzucht-Belohnung |
| Technik | Skia; Rive nur bei nicht überzeugendem Prototyp |
| Veröffentlichung | erst mit allen 20 Arten; reicht die Qualität nicht für alle, geht nach der obersten Vorgabe Qualität vor Umfang (Vorschlag in 16.6) |
| Preis „Refugium für immer“ | 9,99 € wie im Code; 12,99 € nur nach ausdrücklicher Entscheidung |
| Kauf-Extras der Aufzucht | Naturfilm und drei Lichtstimmungen im bestehenden Einmalkauf |
| Einwände aus Abschnitt 16 | vor Phase 2 der Umsetzung annehmen oder ablehnen |
| Reale Haltungsangaben | vor Release durch eine fachkundige Person prüfen lassen |

## 16. Kritische Anmerkungen & Alternativen

Dieser Abschnitt prüft Bastians Vorgaben und auch meinen eigenen Entwurf. Die Gegenvorschläge sind **nicht stillschweigend übernommen**. Bis zu einer Entscheidung gelten die Regeln oben.

### 16.1 Kurzurteil

| Thema | Urteil | Gegenvorschlag |
|---|---|---|
| Echtzeit für alle 20 Arten | Wachstum ja, Pflege nur bedingt | Echte Dauer behalten, Pflege in weiche Zeitfenster und Besuche übersetzen |
| 20/40/60/80/100 % | Verständlich, biologisch aber zu grob | Prozentphasen als Kapitel, zusätzlich 3–6 echte Entwicklungsmomente je Art |
| Einmal pro Art | Richtig gegen Spam, allein zu trocken | Regel behalten, spätere Tiere durch individuelle Erinnerungen aufwerten |
| Monetarisierung | Vertretbar, solange Pflege unberührt bleibt | Beim Start nur bestehenden Hauptkauf erweitern |
| Visuelle Qualität | Größtes Projektrisiko | Prototyp mit Abbruchkriterium, gestaffelte Veröffentlichung, professionelle Illustration einplanen |

### 16.2 Echtzeit-Kopplung

**Zustimmung:** Echte Kalenderzeit ist das Besondere an HatchPal. Rein relative Intervalle, etwa „alle 2 % der Aufzucht füttern“, wären schlechter: Eine Wachtel bekäme etwa täglich Futter, ein dreijähriger Python nur alle 22 Tage. Das wäre weder echt noch verständlich.

**Widerspruch:** Reale Fütterungspläne eins zu eins zu übernehmen, funktioniert auch nicht. Eine Drossel müsste ständig gefüttert werden, eine Schlange bietet tagelang nichts zu tun. Drei Pflichtbesuche täglich über Wochen, besonders bei drei Tieren, sind selbst in meinem Entwurf wahrscheinlich zu viel.

**Gegenvorschlag:**

- Alter und Wachstum bleiben strikt in Echtzeit.
- Fütterung nutzt weiche Tagesfenster. Ein Besuch versorgt alle fälligen Mahlzeiten des Fensters.
- Ziel sind ein guter Besuch täglich und höchstens zwei. Der dritte Futtermoment junger Tiere wird freiwillig und bringt nur eine zusätzliche Szene.
- Schlangen und andere seltene Fresser erhalten dazwischen freiwilliges Beobachten, Einrichten und Häutungsmomente, keinen künstlichen Hunger.
- Vor der Serienproduktion spielen mindestens fünf Personen Drossel, Huhn und Python je zwei Wochen. Wird Pflege als lästig beschrieben, Intervalle lockern.

**Noch deutlicher:** 1095 Tage sind auch nach der Kürzung sehr lang. Viele Nutzer werden das Ende nie sehen. Ich würde Pythons und Kornnattern bei etwa 18 Monaten als „selbstständig“ abschließen und danach passiv weiterwachsen lassen. Die Kornnatter kann real mit 16–18 Monaten geschlechtsreif werden. Beim männlichen Königspython gilt Ähnliches, Weibchen brauchen länger. Zierschildkröte und Krokodil sollten bei einem glaubwürdigen Jungtier-Meilenstein nach etwa zwölf Monaten enden; dieser Wert ist eine Spielentscheidung [A].

### 16.3 Wachstumsphasen

**Zustimmung:** Fünf Etappen sind leicht zu verstehen und begrenzen die Zahl der Hauptfiguren.

**Widerspruch:** Gleichmäßige Prozentwerte sind keine biologische Entwicklung. Beim Wanderfalken passiert fast die gesamte Verwandlung vor 20 %. Danach wartet man bei jeder Etappe 73 Tage auf eher feine Änderungen. Bei der Drossel folgt dagegen alles sehr schnell.

**Gegenvorschlag:** Die Prozentpunkte bleiben als fünf Kapitel. Gefeiert werden zusätzlich echte Momente wie „Augen offen“, „erste Feder“, „erste Häutung“, „erster Flug“ oder „erster Krähversuch“. Zwischen Ereignissen liegen höchstens etwa 45 Tage; notfalls hilft eine kleine, wahre Verhaltensbeobachtung. Diese Momente vergeben keine neuen Belohnungen. In der Oberfläche steht „Junghahn“ statt „60 %“.

Damit würde ich die Rangfolge umdrehen: Biologische Stützpunkte bestimmen das Aussehen, Prozentwerte nur die Übersicht.

### 16.4 Belohnung einmal pro Art

**Zustimmung:** Die Regel ist klar, spamfrei und passt zum Sammeln. Ich würde sie nicht lockern.

**Schwäche:** Das zweite Huhn könnte sich wertlos anfühlen, obwohl es viele Tage Pflege braucht. Besonders unfair wäre ein Abschluss, bei dem wegen der Stationsregel keine Belohnung kommt.

**Gegenvorschlag:**

- Belohnung strikt einmal, **Erinnerungen bei jedem Tier**: eigenes Porträt, Geschlecht, Temperament, Album und eine Zeile im „Familienbuch“ der Art. Das sind Eigenschaften des Tiers, keine sammelbaren Geschenke.
- Kleine natürliche Unterschiede in Zeichnung und Verhalten machen Wiederholung interessant.
- Die Drei-von-fünf-Phasen-Regel würde ich vereinfachen: Gesamte eigene Pflege mindestens 50 %. Der aktuelle Stand ist vor einer Abgabe klar sichtbar.

### 16.5 Monetarisierung

**Zustimmung:** Einmalkäufe und der Schutz der Reserve sind richtig. Kosmetik beeinflusst das Spiel nicht, solange Grundqualität und Belohnungen vollständig bleiben.

**Widerspruch:** „Besonders schöne Entwicklungs-Animationen“ als Kaufanreiz stehen im Konflikt mit „superschön für alle“. Schon ein sichtbares Schloss am großen Abschluss kann den Stolz entwerten. Außerdem ersetzt ein Kosmetikpaket keinen klaren Hauptnutzen.

**Gegenvorschlag:** Zum Start nur den Naturfilm als neuen Kaufvorteil anbieten. Die drei Lichtstimmungen erst ergänzen, wenn sie fertig und deutlich eigenständig sind. Stärkster Kaufgrund bleiben drittes Nest und besondere Tiere. Dieselbe Aufzuchtqualität gilt immer für alle. Vor einer Preiserhöhung auf 12,99 € sollte der erweiterte Umfang tatsächlich veröffentlicht sein. Ob der Naturfilm mehr Käufe bringt, ist eine offene Annahme, keine belegte Prognose.

### 16.6 Technische Machbarkeit der Visualisierung

**Direkte Einschätzung:** Skia kann die nötige Qualität technisch darstellen. Das bedeutet nicht, dass ein Agent 20 anatomisch überzeugende Tiere allein aus Code in Spitzenqualität zeichnen kann. Geschmack, Anatomie und ein einheitlicher Stil sind das Risiko, nicht die Bildrate allein. 120 Hauptzustände plus Geschlechter, Pflegezustände und Animationen sind sehr viel.

**Gegenvorschlag:**

1. Seidenhuhn, Bartagame und Kornnatter als drei verschiedene Körperbauten prüfen. Das Huhn allein beweist nicht, dass Schlangen und Echsen funktionieren.
2. Jede Figur höchstens dreimal grundlegend überarbeiten. Ist sie danach nicht überzeugend, professionelle Illustration oder Rive-Dateien beauftragen.
3. Gemeinsame Bewegungs- und Materialsysteme je Körperbau, aber eigene Silhouette, Gesicht und Zeichnung je Art.
4. Keine Veröffentlichung mit Platzhaltern, aber **auch nicht auf alle 20 Arten warten**. Mein Vorschlag: zuerst Huhn, Wachtel, Stockente, Drossel, Gecko und Bartagame vollständig veröffentlichen.
5. Für andere Arten bleibt das heutige Refugium bestehen. Die App sagt klar, dass ihre Aufzucht später kommt. Bereits geschlüpfte Tiere können dann freiwillig und ohne Nachteil einsteigen. Für Käufer der vier Reserve-Arten muss dies auf der Kaufseite vor dem Kauf ebenfalls klar sein.

### 16.7 Weitere Kritik am eigenen Entwurf

- **Zu viele Werte:** Sättigung, Reserve und fünf Bedürfnisse können in Summe wie Buchhaltung wirken. Alternative: nur Sättigung, Reserve und Sauberkeit simulieren; Wärme automatisch, Bewegung und Kontakt als freiwillige Momente.
- **Wachstumsbremse:** Echt, aber emotional heikel. Ich würde den maximalen Rückstand von 15 % auf 10 % oder höchstens 30 Tage senken, je nachdem, was kürzer ist.
- **Krankheit:** Sie darf nie normaler Alltag sein. Ein erster Release könnte nur „geschwächt“ zeigen und auf „unwohl“ verzichten.
- **Drei aktive Tiere:** Für neue Nutzer eher zu viel. Standard ein Tier in eigener Pflege, weitere freiwillig.
- **Haltungsfakten:** Die Recherche ist eine gute Entwurfsgrundlage, aber keine tierärztliche Prüfung. Vor allem Annahmen zu Wildtieren und Schnabeltier brauchen Fachkontrolle.
- **Nestschmuck:** 20 gute Teile kosten weitere Gestaltungszeit. Zum ersten Release so viele Teile wie veröffentlichte Arten anbieten, statt alle vorab zu bauen.

### 16.8 Meine empfohlene Fassung

Echtzeit-Wachstum mit ein bis zwei angenehmen Besuchen am Tag, fünf Kapitel plus echte Entwicklungsmomente, Belohnungen strikt einmal pro Art, persönliche Erinnerungen für jedes Tier, Naturfilm im bestehenden Hauptkauf und ein Start mit sechs herausragenden Arten. Das ist kleiner als der volle Plan, erfüllt aber den Qualitätsanspruch glaubwürdiger.

## 17. Quellen und Unsicherheiten

Die Recherche nutzte Fachartikel, Tierarzt- und Haltungsleitfäden, Schutzorganisationen sowie einige allgemeine Artenportale. Mehrere Angaben wurden nur als Suchauszug gelesen. Bei abweichenden Werten wurde ein ruhiger App-Rhythmus gewählt. Umsetzende Agenten übernehmen Zahlen aus diesem Plan und prüfen **[A]** gesondert.

- **Seidenhuhn:** [Silkie-Küken](https://silkiechickenexperts.com/blogs/silkie/baby-silkie-chickens-caring-for-the-smallest-of-the-small-chickens), [Geschlechtsmerkmale](https://nordicpoultry.net/en/en-silkie-guide/), [erstes Hühnerjahr](https://www.purinamills.com/getmedia/2be458b7-10f5-4117-acc2-4045f5f71909/PF_First-Year-with-Chickens-Brochure_FINAL_072319.pdf), [Merck Veterinary Manual](https://www.merckvetmanual.com/exotic-and-laboratory-animals/backyard-poultry/management-of-backyard-poultry)
- **Japanwachtel:** [NSW DPI](https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0005/145346/Raising-Japanese-quail.pdf), [RSPCA](https://www.lowimpact.org/wp-content/uploads/Quail-rspca.pdf)
- **Wanderfalke:** [Altersleitfaden](https://www.vandrefalk.dk/Manualer/The_Canadian_Peregrine_Age-PhotoGuide2002.pdf), [Wochenentwicklung](https://www.birdsoutsidemywindow.org/peregrine-faqs/peregrine-chicks-week-to-week-development/), [Peregrine Fund](https://assets.peregrinefund.org/docs/research-library/manual-propagation-2017-02-28_163913.pdf)
- **Schleiereule:** [Barn Owl Trust](https://www.barnowltrust.org.uk/barn-owl-facts/owlets-young-barn-owls/), [Entwicklungsstudie](https://www.mdpi.com/2079-7737/13/10/834), [Beutelieferungen](https://www.humboldt.edu/sites/default/files/wildlife/2025-03/browning20et20al202017.pdf)
- **Schnee-Eule:** [Holt 2016](https://bioone.org/journals/journal-of-raptor-research/volume-50/issue-2/rapt-50-02-131-143.1/Mass-Growth-Rates-Plumage-Development-and-Related-Behaviors-of-Snowy/10.3356/rapt-50-02-131-143.1.full), [Übersicht](https://en.wikipedia.org/wiki/Snowy_owl)
- **Enten:** [Handaufzucht](https://www.birdrehab.com/pages/duckling-hand-rearing-guide), [Brutwärme](https://poultrykeeper.com/incubating-hatching-ducks/raising-ducklings/), [Stockente](https://en.wikipedia.org/wiki/Mallard), [Mandarinente](https://animaldiversity.org/accounts/Aix_galericulata/)
- **Wanderdrossel:** [Altersstufen](https://www.birdfact.com/articles/baby-american-robins), [Nestlinge](https://theamericanrobin.com/06/)
- **Kaiserpinguin:** [Australian Antarctic Program](https://www.antarctica.gov.au/about-antarctica/animals/penguins/emperor-penguin/breeding-cycle/), [NZ Birds Online](https://www.nzbirdsonline.org.nz/assets/95597/1691727447-039_emperor-20penguin.pdf). Das Schlupfgewicht wird mit 150–200 g oder etwa 315 g angegeben; der Code nutzt 315 g.
- **Strauß und Emu:** [Aufzucht](https://watchbird-ojs-tamu.tdl.org/watchbird/article/download/517/501), [Straußenküken](https://www.aavac.com.au/files/1997-01.pdf), [Strauß](https://en.wikipedia.org/wiki/Common_ostrich), [Emu](https://animaldiversity.org/accounts/Dromaius_novaehollandiae/)
- **Leopardgecko:** [Tierarztleitfaden](https://www.iowaveterinaryspecialties.com/documents/BasicLeopardGeckoCare.pdf), [Fütterung nach Alter](https://myriverside.vet/wp-content/uploads/2024/01/client-info-care-sheet-Leopard-Gecko.pdf)
- **Bartagame:** [NC State](https://hospital.cvm.ncsu.edu/services/small-animals/nutrition/how-to-feed-your-bearded-dragon/), [Haltung und Bad](https://atthevets.co.nz/wp-content/uploads/2024/09/Bearded-Dragon-Care-Sheet-A4-compressed.pdf)
- **Jemenchamäleon:** [Pflege](https://www.birdexoticsvet.com/chameleon-care-guide/), [Aufzuchtprotokoll](http://www.chamaeleonidae.com/ewExternalFiles/Diaz%202015%20-%20Cold%20Spring%20Harb.%20Protoc-2.pdf)
- **Königspython:** [Fütterung](https://www.zubairkhalid.com/knowledge/veterinary-medicine/reptile-care/ball-python-feeding), [Haltung](https://royalveterinarycenter.com/en/care-sheets/ball-python)
- **Kornnatter:** [ReptiFiles](https://reptifiles.com/corn-snake/care-guide/corn-snake-food), [Schlüpflinge](https://reptichip.com/blogs/animals/corn-snakes). Die langsame Farbentwicklung beruht vor allem auf Halterberichten.
- **Suppenschildkröte:** [Reifealter](https://animaldiversity.org/accounts/Chelonia_mydas/), [Aufzucht auf Tahiti](https://archimer.ifremer.fr/doc/00000/1798/1430.pdf), [Fütterungsfrequenz](https://ecotox.oehha.ca.gov/citation/optimal-feeding-frequency-captive-head%E2%80%90started-green-turtles-chelonia-mydas)
- **Zierschildkröte:** [Pflege](https://treeoflifeexotics.vet/education-resource-center/for-clients/turtles/painted-turtle-care), [Fütterung](https://www.austinsturtlepage.com/Care/caresheet-eastern_painted.htm), [Reifealter](https://en.wikipedia.org/wiki/Painted_turtle)
- **Leistenkrokodil:** [IUCN-Leitfaden](https://www.iucncsg.org/365_docs/attachments/protarea/227c50b2e92bf796cbb1573bdd348b12.pdf), [Haltungsrichtlinie](https://cdn.environment.sa.gov.au/environment/images/DENR-Crocodile-Guidelines.pdf), [Reifealter](https://animaldiversity.org/accounts/Crocodylus_porosus/)
- **Schnabeltier:** [Mütterliche Pflege und Entwicklung](https://www.researchgate.net/publication/345383754_Maternal_care_of_platypus_nestlings_Ornithorhynchus_anatinus), [Brutbiologie](https://hdl.handle.net/11343/217187)
