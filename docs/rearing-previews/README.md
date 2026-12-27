# Vorschau der Entwicklungsstadien

- `index.html`: interaktiv im Browser. Art wählen, Wachstum abspielen oder schieben, Henne/Hahn, hell/dunkel.
- `schlupf.html`: die Schlüpf-Zeremonie zum Tippen oder automatisch, mit Ton. Erzeugt mit `node scripts/rearing/render-hatching-preview.cjs`; Zeiten, Federn, Risse, Texte und Lautstärken kommen aus dem App-Code. Haptik wird nur angezeigt.
- `alle-stadien.png`, `alle-stadien-dunkel.png`: alle Arten auf einen Blick.
- `silkie_chicken.png`, `bearded_dragon.png`, `corn_snake.png`: je Art.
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
