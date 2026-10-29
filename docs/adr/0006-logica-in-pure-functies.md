# 0006 Rekenwerk in pure functies, componenten tonen alleen

- Status: Aanvaard
- Herkomst: Voorstel

## Beslissing

Alles wat iets beslist of berekent, staat in `web/src/lib/` als pure functie zonder Vue of store: `format`, `gear`, `ride`, `sync`, `today`, `training`, `tips`, `bikeArt`. Vue-componenten halen gegevens uit de store, roepen die functies op en tonen het resultaat. `store.js` doet de API-aanroepen en houdt de toestand bij.

## Gevolgen

- Regels zijn testbaar zonder browser (Vitest, `web/tests/`).
- Een nieuwe regel hoort in `lib/` met een test erbij, niet in een `computed` in een component.
- `BikeStage.vue` werkt nog rechtstreeks op de getekende SVG (hotspots, inzoomen). Dat is tekenwerk, geen regel, en blijft daar.
