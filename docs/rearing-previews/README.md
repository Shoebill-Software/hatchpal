# Vorschau der Entwicklungsstadien

- `arten.html`: alle 20 Arten in drei Stadien auf einer Seite.
- `index.html`: Wachstum der drei Arten mit Aufzucht, interaktiv im Browser. Art wählen, Wachstum abspielen oder schieben, Henne/Hahn, hell/dunkel.
- `schlupf.html`: die Schlüpf-Zeremonie bis in den Lebensraum, zum Tippen oder automatisch, mit Ton. Erzeugt mit `node scripts/rearing/render-hatching-preview.cjs`; Schale, Bruchstücke, Bühne, Zeiten, Texte und Lautstärken kommen aus dem App-Code. Haptik wird nur angezeigt, die Aufzuchtansicht nur angedeutet.
- `alle-stadien.png`, `alle-stadien-dunkel.png`: alle Arten auf einen Blick.
- `<art>.png`: je Art ein Bild, zum Beispiel `snowy_owl.png`.
- `befinden.png`: dünn, rundlich, schmutzig und geschwächt.

Alles wird aus den echten App-Figuren erzeugt: `node scripts/rearing/render-stage-previews.cjs`. Bilder nie von Hand ändern. Das Rendering läuft im Browser; die Abnahme auf einem iPhone steht noch aus.

## Prüfung vom 27.12.2026

| Art | Gefunden | Geändert |
|---|---|---|
| Seidenhuhn | Kamm wirkte als brauner Punkt neben dem Auge | gelappter, roter Kamm direkt auf dem Schnabel |
| Seidenhuhn | glatte Kontur, Schopf wie eine Mütze | flaumige Kontur, Schopf mit dem Kopf verbunden, dunkles Gesicht |
| Seidenhuhn | Beine des halbwüchsigen Tiers wie Stäbe | befiederte Schenkel |
| Bartagame | Kopf wie aufgesetzt, kaum Körperspannung | neuer Körperbau, aufgerichtete Haltung, Bart wächst mit dem Alter |
| Bartagame | Schultern wie Röhren, Höcker am Schwanz, strenger Blick | weiche Übergänge, hinteres Bein versetzt, ruhige Braue |
| Kornnatter | Körper stand senkrecht in der Luft | liegt in Schlingen auf dem Boden, Hals erhoben |
| Kornnatter | eckige Sattelflecken, stumpfer Schwanz | runde Flecken, spitz auslaufender Schwanz |
| Geschwächte Tiere | Hintergrund schien durch den Körper | blassere Farben statt Transparenz |
| Hintergrund | schwebendes Blatt, Knick im Hügel, Tiere neben Stein und Nest | Pflanze am Boden, weiche Hügel, Tiere stehen richtig auf |

## Alle 20 Arten neu gezeichnet (27.12.2026)

- 17 Arten hatten nur ein grobes Jungtier- und ein grobes Erwachsenenbild. Sie haben jetzt drei eigene Stadien. Die alten Bilder sind gelöscht, Zeremonie, Journal und Refugium zeigen die neuen.
- Schnee-Eule: neues Küken mit offenen gelben Augen, die erwachsene Eule behält Gesicht und Zeichnung.
- Seidenhuhn (halbwüchsig), Bartagame und Kornnatter wurden nachgeschärft.
- Zweite Runde: Flügel der halbwüchsigen Schnee-Eule, Mauser des Pinguins, Straußenküken, Schwanz des jungen Schnabeltiers, eigene Haltungen für Wachtel-, Stockenten- und Mandarinentenküken, wärmeres Drosselküken, eigene Haltungen der Schildkröten.
- Alle Tiere stehen auf derselben Bodenlinie, keines schwebt.
- Die Aufzucht gibt es weiter nur für Seidenhuhn, Bartagame und Kornnatter. Bei den anderen Arten zeigt das Blatt für „Halbwüchsig“ den halben Weg bis zum erwachsenen Tier.

## Schlupf

- Am 27.12.2026 im iOS-Simulator aufgezeichnet: Seidenhuhn, Kornnatter und Wachtel. Zwischen Zeremonie und Aufzucht bleibt das Tier an derselben Stelle. Auf einem iPhone noch nicht geprüft.
- Am 27.12.2026 im Simulator: Ein Seidenhuhn, dessen Ei 200 Tage gewartet hat, startet als Jungtier. Meeresschildkröte und Pinguin stehen sichtbar auf dem Boden.
- Alle 20 Eier haben eigene Risse und Bruchstücke, berechnet aus ihrer Form.
- Die Zeremonie liegt als Ebene über allen Ansichten. Als Systemfenster ließ iOS kurz das leere Nest durchscheinen.
- Kornnatter: Das Jungtier ist länger und kräftiger, damit es zu seinem Ei passt. Nach dem Schlupf rückt die Ansicht näher an das Tier und fährt beim Wechsel in den Lebensraum auf dessen Größe zurück.
- Schalenbruch im Simulator (Entwicklungsversion, vier Läufe): 60 Bilder pro Sekunde, längstes Einzelbild 29 ms. Das gilt nicht als Messung für ein echtes iPhone.
