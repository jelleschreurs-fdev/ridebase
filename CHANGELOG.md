# Wijzigingen

Versies volgen `0.minor.patch`. Ridebase vraagt een vaste minorversie van mywhoosh-sync ([ADR 0001](docs/adr/0001-bovenop-mywhoosh-sync.md)).

## 0.2.7 (2026-11-10)

### Opgelost
- `ridebase coach` liep op Windows vast bij uitvoer naar een bestand (tekenset cp1252).
- Drempel: beste vermogens uit verschillende bronnen (Garmin meet 2/5/10/20 min, eigen bestanden 3/7/12 min) gaven een curve die soms steeg met de duur. De curve wordt nu dalend gemaakt voor de schatting.

## 0.2.6 (2026-11-10)

### Toegevoegd
- Coach, stap 3 (nog zonder scherm): `ridebase coach` toont fitheid, vermoeidheid en vorm (42/7 dagen, met geschatte belasting van ritten die niet in Garmin staan), je drempel (CP) uit je beste vermogens van 2 tot 20 minuten met een betrouwbaarheid en de reden, vermogenszones, en een herstelsignaal uit HRV-trend en rusthartslag. Ook de opbouwgrens met vangrails zit in het model. Vraagt mywhoosh-sync 0.2.6 (vermogenscurve per Garmin-activiteit).

## 0.2.5 (2026-11-10)

### Gewijzigd
- Training is herwerkt: de lange tabel is vervangen door weken. Bovenaan staat de week van de gekozen rit met de belasting per dag, daaronder de rit over de volle breedte, onderaan alle weken dichtgeklapt behalve de huidige. Op gsm hetzelfde, met grotere tikvlakken.
- De kaart Belasting (4 weken en verhouding) staat alleen nog op Lichaam.
- Leesbaar adres `http://ridebase.localhost:8787/` (vraagt mywhoosh-sync 0.2.3 of nieuwer).

## 0.2.4 (2026-11-01)

### Toegevoegd
- Blijft MyWhoosh bezet nadat je zelf op ophalen tikte, dan krijg je twee uitwegen: de app op het andere toestel sluiten (bij terugkeren naar Ridebase wordt meteen opnieuw geprobeerd), of de rit als FIT-bestand downloaden op mywhoosh.com en toevoegen. Ridebase logt een ander toestel nooit zelf uit.

## 0.2.3 (2026-11-01)

### Toegevoegd
- Bij "MyWhoosh in gebruik" een knop "Klaar met rijden? Nu ophalen", ook op gsm, zodat je niet op de volgende poging moet wachten.

## 0.2.2 (2026-11-01)

### Opgelost
- Tijdens een rit op een ander toestel toont Sync niet langer een rode fout "already logged in from another device", maar een rustige melding dat de rit na afloop wordt opgehaald. Vereist mywhoosh-sync 0.2.1.

## 0.2.1 (2026-10-29)

Gsm: minder tegelijk, details op vraag ([ADR 0008](docs/adr/0008-mensgericht-en-toegankelijk.md), punt 9).

### Gewijzigd
- Vandaag: tegels met één kort woord in plaats van een zin, eerst "Aandacht" (drie punten, de rest op vraag, zonder herhaling van de tegels), dan een compacte laatste rit met "Bekijk de rit".
- Training: de ritkaart toont duur, afstand en vermogen; verloop, hartslagzones en fietskeuze achter "Verloop, zones en fiets". De belasting toont het getal, de verhouding en de belangrijkste opmerking; het verloop van 4 weken op vraag.
- Lichaam: bereik en hartslagzones samen ingeklapt.
- Materiaal: eerst wat aandacht vraagt (minstens vier onderdelen), alle onderdelen en de gebruiksdetails op vraag; geen dubbele knop om te beheren.
- Sync: standaard "Te doen" in plaats van alles; de uploadbalk toont alleen de knop en het aantal meldingen.
- Beschrijvende ondertitels verdwijnen op gsm; datum en totalen blijven.

## 0.2.0 (2026-10-29)

Gsm opnieuw ontworpen in plaats van verkleind ([ADR 0008](docs/adr/0008-mensgericht-en-toegankelijk.md), punt 8).

### Gewijzigd
- Navigatie onderaan met pictogrammen en tellers; de kop bovenaan is alleen nog merk, periode of vernieuwen, en koppeling.
- Ritkaart: eerst de fiets, dan het getal, dan de cijfers in een raster van twee; vermogen en cadans als gewone cijfers in plaats van onleesbaar kleine labels in de tekening; fietskeuze en onderdelen op één rij.
- Training en Materiaal: lijsten met één tik per rij in plaats van afgesneden tabellen.
- Sync: knoppen naast elkaar op gelijke breedte, kortere weektitels, geen dubbele kolomkop, grotere aanvinkvakjes; de uploadbalk toont één melding en blijft boven de navigatie.
- Aandacht: elke regel is in zijn geheel aan te tikken.
- Dialogen schermvullend met Sluiten en Opslaan altijd onderaan in beeld.
- Meldingen verschijnen boven de navigatie.

## 0.1.3 (2026-10-29)

Kritische doorloop: fouten, toegankelijkheid en gebruiksgemak ([ADR 0008](docs/adr/0008-mensgericht-en-toegankelijk.md)).

### Opgelost
- Materiaal en Lichaam liepen op gsm breder dan het scherm.
- Training toonde "Geen activiteiten" terwijl de ritten nog laadden.
- Op gsm viel de tab Sync buiten beeld; de vijf tabs passen nu naast elkaar.
- Een andere periode veranderde ongemerkt Vandaag en Lichaam; die gaan nu altijd over vandaag.
- Sluiten van "Onderdelen beheren" gooide wijzigingen stil weg.
- Zolang materiaal laadde, stond er "Nog geen fietsen" en "Fiets en onderdelen toevoegen".

### Gewijzigd
- Standaardperiode: de laatste 4 weken in plaats van de lopende maand.
- De periode staat alleen nog op Training en Sync; elders een knop Vernieuwen.
- Uploaden gebeurt op één plek: de ritkaart verwijst met "Naar Garmin sturen" naar Sync.
- Vervangen kan 10 seconden ongedaan gemaakt worden; een fiets verwijderen vraagt bevestiging.
- Materiaal laadt apart, zodat een trage Garmin de rest niet ophoudt.
- Paginatitel per scherm.

### Toegankelijkheid
- Contrast van "na uploaden" en van de oranje rijen in Sync naar minstens 4,5:1.
- Getekende fiets als groep met knoppen in plaats van een afbeelding met verborgen knoppen; zichtbare focusring op onderdelen.
- Focus gaat naar het detailpaneel bij inzoomen en terug bij uitzoomen.
- Juiste rollen in de fietsdialoog, labels voor beide dialogen, tellers in de navigatie voorgelezen als tekst.
- Geen zoomanimatie bij "minder beweging".

## 0.1.2 (2026-10-29)

### Gewijzigd
- Inzoomen draait de fiets licht in 3D: de kant met het onderdeel komt naar voren en steekt uit de kaart (achteraan links, vooraan rechts), de andere kant verdwijnt achter de kaartrand. Bij een onderdeel vooraan staat het detailpaneel links.

## 0.1.1 (2026-10-29)

### Gewijzigd
- Inzoomen op een onderdeel vergroot de hele fiets matig in plaats van sterk in te zoomen binnen de kaart. De fiets mag links en boven uit de kaart steken; op gsm wordt de kaart hoger zodat fiets en detail allebei passen.
- De sluitknop van het detailpaneel ligt niet langer onder de titel.

## 0.1.0 (2026-10-29)

Eerste versie als aparte repo.

- Schermen Vandaag, Training, Lichaam, Materiaal en Sync in Vue 3.
- Fietsen en onderdelen overgenomen uit mywhoosh-sync: km per onderdeel uit ritten, binnen/buiten, natte ritten, fiets per rit, vervangen met historiek, tips.
- Getekende fietsen met hotspots en inzoomen.
- Kwaliteit: Vitest op het rekenwerk, ESLint, ruff, CI met controle van de gebouwde app.
- Documentatie: architectuur, functionele beschrijving, beslissingen.
- Vereist mywhoosh-sync 0.2.x.
