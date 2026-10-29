# 0005 Fietsen worden getekend, nooit gefotografeerd

- Status: Aanvaard
- Herkomst: Eigen beslissing ("de cartoon is de stijl; de echte fietsen dienen als richting, voor privacy en merk")

## Context

Een tussenversie gebruikte uitgeknipte foto's van de eigen fietsen. Die hadden gaten en achtergrondresten en toonden merken en modellen.

## Beslissing

Elke fiets wordt getekend uit een handvol instellingen (`look`: type, frame-opbouw, achtervork, stuur, wielen, remmen, kleuren, waar het accent komt). Geen foto's, geen logo's, geen modelnamen. De vorm volgt de echte fiets, zonder een kopie te zijn. Oude foto's worden verwijderd uit de datamap zodra de fietsen bewaard worden.

## Gevolgen

- Delen of een schermafbeelding maken toont geen merk of eigen fiets.
- `bikeArt.js` is groot en bouwt SVG als tekst. De tests bewaken dat er nooit een `<image>` in komt, dat er per actief onderdeel één hotspot is en dat twee tekeningen op één pagina niet botsen.
- Inzoomen vergroot de hele fiets matig (×1,5 op een computer, ×1,45 op gsm) in plaats van één onderdeel sterk uit te vergroten. Zo blijft de fiets herkenbaar. Hij mag links en boven uit de kaart steken, net als in de gewone weergave; rechts en onder knipt de kaart, waar het detailpaneel staat. De berekening staat in `lib/zoom.js` en is getest.
- Inzoomen herberekent de belichtingsfilters op groter formaat. Zonder grafische kaart duurde dat in een test enkele seconden. Op gewone hardware nog te controleren.
