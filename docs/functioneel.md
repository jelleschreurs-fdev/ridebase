# Functionele beschrijving

Wat Ridebase doet en welke regels gelden. Waarden met *aanname* zijn werkwaarden; zie de gekoppelde beslissing.

## Doel

Training, lichaam en materiaal op één plek opvolgen en bijsturen, op je eigen computer.

## Schermen

De periode (standaard de laatste 4 weken) staat alleen op Training en Sync; Vandaag, Lichaam en Materiaal gaan altijd over nu. Uploaden gebeurt alleen bij Sync ([ADR 0008](adr/0008-mensgericht-en-toegankelijk.md)).

### Vandaag
- Vier tegels: belasting van 7 dagen, herstel, materiaal, sync. Elke tegel leidt naar zijn scherm.
- De laatste rit (ritkaart) over de volle breedte, compact.
- Daaronder **Aandacht**, in deze volgorde: nieuwe ritten die nog niet in Garmin staan, onderdelen die te vervangen zijn of bijna op (maximaal 4), opmerkingen over je belasting, ontbrekende Garmin-koppeling.

### Training
- Bovenaan de week van de gekozen rit: zeven dagen met hun belasting (Garmin, en gestreept wat geschat is voor ritten die nog niet in Garmin staan), het weektotaal en pijlen naar de vorige of volgende week met ritten. Een dag met een rit openen toont die rit.
- Daaronder de ritkaart over de volle breedte maar compact (de fiets op beperkte maat), met vorige en volgende rit.
- Onderaan alle weken van de periode, nieuwste eerst, elk met totaal en een minigrafiek per dag. Alleen de week van de gekozen rit staat open; de rest klap je open op vraag. Klikken op een rit opent ze in de ritkaart.
- De belasting van 4 weken en de verhouding staan op Lichaam.

### Lichaam
- HRV, rusthartslag, slaap en Body Battery van de laatste 14 dagen, je HRV-bereik en je hartslagzones. Alleen met de Garmin Personal API.
- Belasting en verhouding (zie Regels).

### Materiaal
- Eén fiets tegelijk, getekend ([ADR 0005](adr/0005-getekende-fietsen.md)). Wisselen met de knoppen boven de fiets of via een link (`/materiaal?fiets=<id>`).
- Over een onderdeel bewegen toont km, leeftijd en slijtage. Klikken zoomt matig in en draait de fiets licht: de kant met het onderdeel komt naar voren en steekt uit de kaart, de andere kant verdwijnt erin. Het detailpaneel staat aan de andere kant dan het onderdeel. Het toont km, slijtage, tips, eerdere onderdelen van hetzelfde type, en de knoppen **Vervangen door nieuw** (twee keer klikken, daarna 10 seconden ongedaan te maken) en **Bewerken**.
- Tabel met alle onderdelen, dringendste eerst; vervangen onderdelen kun je tonen.
- **Onderdelen beheren**: fietsen toevoegen of verwijderen (met bevestiging), sluiten zonder bewaren vraagt eerst of je je wijzigingen kwijt wilt, koppelen aan een fiets in Garmin, binnen/buiten, uitzicht, en per onderdeel naam, datum, waar het meetelt, grens en km bij montage.
- **Loopschoenen** onder de fietsen: per schoen de km, verdeeld over buiten en loopband (balk en tekst, niet alleen kleur), sessies, laatste sessie, en hoe ver de schoen tot zijn grens is (standaard 700 km). Km komen uit loopsessies in Garmin; een sessie op de loopband (`treadmill_running`, `indoor_running`) telt als binnen.
- Welke schoen bij een sessie hoort: zelf gekozen in de ritkaart, anders de schoen die in Garmin aan de activiteit hangt, anders de schoen die op die dag in gebruik was voor buiten of de loopband (de laatst in gebruik genomen eerst).
- **Schoenen beheren**: schoenen uit Garmin overnemen met één klik (naam, koppeling en Garmins grens), naam, sinds, grens, km bij aankoop, telt voor buiten en/of loopband, uit gebruik (historiek blijft) of verwijderen (met bevestiging).

### Sync
Het scherm van mywhoosh-sync, met dezelfde regels (zie de functionele beschrijving van de sync).

**MyWhoosh in gebruik.** MyWhoosh laat één sessie tegelijk toe. Ridebase logt een ander toestel nooit uit, want dat kan een lopende rit onderbreken. In drie stappen:
1. Automatisch: een rustige melding, en om de 20 minuten opnieuw proberen. Meestal volstaat dat: na je rit lukt het vanzelf.
2. Zelf: "Klaar met rijden? Nu ophalen". Blijft het bezet, dan vraagt Ridebase om de app op het andere toestel te sluiten; zodra je terugkomt naar Ridebase wordt meteen opnieuw geprobeerd.
3. Altijd mogelijk: via de knop naar je activiteiten op service20.mywhoosh.com, de rit als FIT-bestand downloaden en toevoegen bij Sync. Die weblogin staat los van de app-API van de tool.

### Ritkaart (op Vandaag en Training)
- Groot getal: de trainingsbelasting uit Garmin, anders een schatting, anders de duur.
- Duur en afstand, hartslag, en het weer als Garmin het kent.
- Vermogen en cadans bij de fiets, het verloop van vermogen (of hartslag) met de zwaarste 5% gemarkeerd, en tijd per hartslagzone.
- De fiets van de rit, met waar die keuze vandaan komt (zelf, Garmin, regel) en een keuzelijst om ze te wijzigen. Bij een loopsessie: de schoen, buiten of loopband, en de km van die schoen.
- De uploadstatus, en bij een rit die nog niet in Garmin staat een knop **Naar Garmin sturen** die naar Sync gaat.

- **Sessiedetails** (Training, onder de ritkaart): gemiddelden in tegels met de vergelijking tegenover gelijkaardige eerdere sessies; het verloop als grafiek (tempo/snelheid, hartslag, hoogte, gemiddelde) met het zwaarste en makkelijkste stuk, hartslagdrift en gelijkmatigheid; het materiaal met vervangadvies.
- **Loopschoenen in 3D** op de ritkaart van een loopsessie; de getekende versie blijft als terugval.

## Regels

### Fiets per rit
Zelf gekozen, anders de fiets in Garmin, anders binnen- of buitenfiets. Details in [ADR 0003](adr/0003-fiets-per-rit.md).

### Wat meetelt voor een onderdeel
- Ritten tussen montage en vervanging, op de fiets van dat onderdeel.
- Volgens de keuze per onderdeel: binnen, buiten of allebei. Standaard tellen banden, wielen, remblokken en de buitencassette alleen buiten, de trainercassette en de trainer alleen binnen, de rest allebei.
- Km bij montage worden opgeteld.

### Slijtage en vervangen ([ADR 0004](adr/0004-slijtageregels.md))
- Slijtage-km = km + natte km × (natfactor − 1). *Aanname* voor de natfactoren.
- Slijtage = slijtage-km ÷ km-grens, of de leeftijd ÷ maandgrens als die verder staat.
- Vervangdatum = de vroegste van: resterende km aan het tempo van de laatste 8 weken, of de leeftijdsgrens.
- **Te vervangen**: 100% of de datum is voorbij. **Bijna op**: vanaf 80% of binnen 30 dagen. *Aanname*.
- Vervangen bewaart het oude onderdeel met einddatum; het verschijnt bij "Vorige" en voedt het advies voor het volgende.

### Belasting
- Deze week (7 dagen) tegenover het gemiddelde van 4 weken. Tussen 0,8 en 1,3 is in balans; boven 1,3 waarschuwing, boven 1,5 rood. Een vuistregel, geen diagnose.
- Ritten die nog niet in Garmin staan, krijgen een geschatte belasting op basis van je eigen ritten.

### Herstel
- HRV onder je bereik of een rusthartslag die minstens 3 slagen boven je gemiddelde ligt, geeft een waarschuwing.

### Tips
- Per onderdeel maximaal 5, eerst een waarschuwing als het onderdeel te vervangen is.
- Gebaseerd op km, natte km, binnen/buiten, gemiddeld vermogen, leeftijd, de naam van het onderdeel (bv. "gewaxt", "tubeless", "4-season", breedte in mm) en het vorige onderdeel van hetzelfde type.
- Richtlijnen, geen voorschrift. Dat staat ook onder de tips.

## Buiten bereik (voorlopig)
- Fietskeuze uit Strava ([ADR 0003](adr/0003-fiets-per-rit.md)).
- Vermogenscurve, FTP-verloop, gewicht.
- Meerdere gebruikers of toegang van buitenaf.
