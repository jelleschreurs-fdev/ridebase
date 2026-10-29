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
- Inzoomen vergroot de hele fiets matig (×1,5 op een computer, ×1,4 op gsm) en draait hem licht in 3D (14°, op gsm 9°). Eigen beslissing: de kant waar het onderdeel zit, komt naar voren en steekt uit de kaart; de andere kant draait weg en verdwijnt achter de kaartrand. Een onderdeel achteraan steekt links uit (tot 200 px, in de lege paginamarge); een onderdeel vooraan steekt rechts uit (tot 90 px, want daar ligt meestal een andere kaart) en het detailpaneel schuift dan naar links. De berekening staat in `lib/zoom.js` en is getest.
- Inzoomen herberekent de belichtingsfilters op groter formaat. Zonder grafische kaart duurde dat in een test enkele seconden. Op gewone hardware nog te controleren.
