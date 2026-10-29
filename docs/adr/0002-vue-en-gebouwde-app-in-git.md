# 0002 Vue 3 met Vite; de gebouwde app staat in git

- Status: Aanvaard
- Herkomst: Vue is een eigen beslissing; build in git en geen TypeScript zijn voorstellen

## Context

De oude interface was één HTML-bestand van ruim 2000 regels met tekst-sjablonen. Met vijf schermen werd dat onwerkbaar.

## Beslissing

- Vue 3 met `<script setup>`, vue-router en Vite, in `web/`.
- De build gaat naar `ridebase/static/app` en wordt gecommit. Wie Ridebase installeert, heeft geen Node nodig.
- Geen TypeScript. Het rekenwerk zit in kleine, geteste JavaScript-modules (zie 0006); dat dekt het grootste risico. JSDoc op die modules is de volgende stap als de code groeit.
- Eén gedeelde reactieve store (`store.js`) in plaats van Pinia. Voor vijf schermen volstaat dat.

## Gevolgen

- Na elke wijziging in `web/` moet `npm run build` gedraaid en de uitvoer gecommit worden. CI faalt als de gebouwde app niet overeenkomt met de broncode.
- `.npmrc` zet `legacy-peer-deps=true`, omdat npm 10 vastloopt op optionele peer-afhankelijkheden van Vitest 4.
- `base.css` is de globale stylesheet van de oude interface; nieuwe stijlen staan in `app.css`. Opsplitsen per component kan later.
