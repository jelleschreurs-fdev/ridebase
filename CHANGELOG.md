# Wijzigingen

Versies volgen `0.minor.patch`. Ridebase vraagt een vaste minorversie van mywhoosh-sync ([ADR 0001](docs/adr/0001-bovenop-mywhoosh-sync.md)).















## 0.2.57
- Overzichtsgrafiek in een rijkere stijl: vloeiende lijnen die exact door elk punt gaan zonder over te schieten (monotone interpolatie, `lib/smooth.js` met tests), zachte kleurvlakken tot de gemiddelde-lijn die in elkaar overvloeien (overlay: multiply in licht, screen in donker), en een zachte halo rond het laatste punt.
- De gemiddelde-lijn is een kleurverloop van de vier cijfers (ook in de legende).
- Hover of inzoomen licht het vlak van dat cijfer sterker op; de andere vervagen.

## 0.2.56
- Tegels in een bord tonen een algemene status met gekleurd bolletje: Goed (groen), Normaal (blauw), Let op (oranje). Zelfde woorden voor elk cijfer; de details staan in het advies en de uitleg. Geen kleurbol per cijfer meer in de tegels (de legende onder de grafiek blijft).
- Belasting: de meter "Tegenover 4 weken" staat verticaal gecentreerd naast de tegels.

## 0.2.55
- Inzoomen: een bandlabel dat op de waarde van vannacht zou vallen, wordt weggelaten.
- Tegels naast de grafiek: een lange status loopt over een tweede regel in plaats van afgekapt te worden.

## 0.2.54
- Overzicht: algemene legende met een gekleurde bol per cijfer; de tegels gebruiken dezelfde bollen. De status staat in die tegels als gekleurde tekst (geen twee bollen in één tegel).
- Gemiddelde-lijn beter zichtbaar en duidelijker benoemd: "gemiddelde per cijfer (14 d)". Korter: "elk cijfer t.o.v. zijn eigen gemiddelde", "boven/onder gemiddelde".

## 0.2.53
- Herstel krijgt dezelfde opbouw als Belasting: grafiek 3/4, tegels gestapeld rechts 1/4. Een kleurstreepje bij elke tegel = de kleur van zijn lijn (de tegels zijn ook de legende); grafiek hoger zodat er geen leeg vak onder de grafiek ontstaat.
- 24 px lucht tussen grafiek en tegels; 20 px onder de grafiek voor het advies begint.
- Nieuw herbruikbaar component `AdviceList` voor "Advies" en "Opmerkingen" (zelfde opbouw en ruimte); op gsm loopt de zin onder de naam.
- CSS-fout (losse accolade) uit 0.2.51 hersteld.

## 0.2.52
- Belasting: grafiek en tegels in een verhouding 3/4 en 1/4 (met scheidingslijn); tegels weer op normale grootte.

## 0.2.51
- Belasting: "Laatste 7 dagen" en "Tegenover 4 weken" staan gestapeld in de rechterstrook naast de grafiek (124 px, zelfde breedte als de labelstrook bij Herstel); de rij tegels eronder valt weg. Op gsm staan ze nog onder de grafiek.
- "+x na uploaden" staat nu als advies onder de grafiek in plaats van in de tegel.
- MetricBoard: nieuwe optie `side`; MetricTile: nieuwe variant `compact`.

## 0.2.50
- Subtielere overgangen: korter (0,3 s) met een zachte curve, vervaagde lijnen blijven beter zichtbaar, geen dikkere lijn bij hover of inzoomen, punten en labels verschijnen sneller en zachter.
- Belasting: onderaan dezelfde ruimte als opzij (24 px); de dubbele zin "Blauw is deze week" onder de grafiek is weg (de legende zegt het al).

## 0.2.49
- Alle grafieken even breed als het overzicht: één vaste rechterrand voor lijnen, staven, meter en zones.
- Rusthartslag staat niet meer omgekeerd: hoger in de grafiek is een hogere waarde. As-labels zijn nu "boven/onder je gemiddelde"; de uitleg van rusthartslag zegt dat lager beter is. Zelfde voor tempo en hartslag bij Deze rit.
- Belasting: opmerkingen als eigen blok met titel en lucht onderaan; elke kaart krijgt onderaan dezelfde ruimte.

## 0.2.48
- Echt inzoomen: het assenstelsel blijft hetzelfde, alleen het bereik van de y-as krimpt rond het gekozen cijfer. Alle lijnen schuiven mee; de andere blijven zichtbaar maar vervaagd en vallen buiten beeld waar ze te ver afwijken. Band, waarschuwingsgrens en waarde tonen rechts hun echte eenheid (ook correct bij omgekeerde reeksen zoals rusthartslag).
- Geen dubbele uitleg meer onder de grafiek ("Laatste 14 nachten", "Hoogste stand per dag…"): de kaartkop zegt dat al.
- Geen dubbele lijn meer tussen advies en uitleg.
- "Alles tonen" lijnt rechts uit met de inhoud van de kaart.

## 0.2.47
- Inzoomen: klik je op een tegel die in de overzichtsgrafiek staat, dan blijft het dezelfde grafiek. De andere lijnen vervagen, de gekozen lijn schuift naar zijn eigen waarden en het normale bereik en de waarschuwingsgrens komen erbij. "Alles tonen" zoomt weer uit.
- Adviezen staan niet meer in de tegels maar als apart blok "Advies" onder de tegels; klik op een advies om dat cijfer te openen.
- Grafiekovergangen pas na de eerste meting (geen schuivende lijnen bij het laden); respecteert "beperkte beweging".

## 0.2.46
- Belasting en Deze rit gebruiken nu ook `MetricBoard`: grafiek bovenaan, tegels eronder, uitleg onderaan.
- Belasting: overzicht = belasting per dag over 4 weken (met geschatte ontbrekende ritten gearceerd); tegels "Laatste 7 dagen" en "Tegenover 4 weken" (meter met gezond bereik).
- Deze rit: overzicht = tempo/snelheid en hartslag over je vorige vergelijkbare sessies; zones en "afstand per hartslag" openen in hetzelfde bord.
- Lichaam: Herstel en Belasting onder elkaar op volle breedte.
- Grafieken schalen niet meer mee: de breedte volgt de kaart in pixels, tekst blijft overal even groot (gsm-uitzondering vervalt).
- `MetricChart`: nieuwe soort `gauge`, staven met geschat deel (`extra`).

## 0.2.45
- Herstel: één grafiek bovenaan met alle vier de cijfers tegenover je eigen gemiddelde (omhoog = beter). Klik op een tegel: de grafiek toont alleen dat cijfer, de uitleg verschijnt onder de tegels. "Alles tonen" of nog eens klikken gaat terug.
- Hover over een tegel licht zijn lijn in het overzicht op.
- Hele tegel is klikbaar (toetsenbord: Enter of spatie); op desktop een hoverstate in plaats van een ⓘ, op touch blijft een klein ⓘ als hint.
- Smalle tegels zetten de status onder de naam in plaats van hem af te kappen.
- Herbruikbaar: nieuwe componenten `MetricBoard`, `MetricInfo`, `CardHead`, `StatusDot`; `lib/spark.js` en `lib/overview.js` met tests vervangen dubbele code.

## 0.2.44
- Eén tegelcomponent (`MetricTile.vue`) voor alle cijfers; Herstel en Deze rit lussen er nu over in plaats van eigen markup.
- Kopregel van een tegel is een raster: naam, status en ⓘ staan op één lijn, het icoon zit verticaal gecentreerd op de tekst.
- Vaste rijhoogtes (kop, getal, lijntje, zin); regels die geen enkele tegel gebruikt, vallen weg.

## 0.2.43 (2026-12-22)

### Opgelost
- Wisselen tussen tegels werkte niet: het onzichtbare raakvlak van de ⓘ-knop van de laatste tegel lag over de hele kaart, waardoor elke klik op die tegel belandde. Je kon daardoor niet sluiten en niet elk cijfer openen. Het raakvlak blijft nu rond de knop. Nagelopen op computer en gsm: elk cijfer openen, wisselen, sluiten, in Herstel, Belasting, Deze rit en de hartslagzones.

## 0.2.42 (2026-12-22)

### Gewijzigd
- Alle tegels zijn identiek opgebouwd, met elke regel op dezelfde hoogte: naam, status en ⓘ op één lijn; het getal met zijn eenheid (ms, bpm, max, uren) op één basislijn; het lijntje mag licht onder het getal schuiven; de zin ('Train zoals gepland', 'Klaar voor een zware training') onderaan, in elke tegel op dezelfde hoogte en kleiner.
- 'HRV vannacht' heet nu 'HRV', zodat de kopregel niet meer breekt.
- Op gsm toont de kopregel de status als bolletje naast de ⓘ; de volledige status staat in de uitleg en wordt voorgelezen door een schermlezer.

## 0.2.41 (2026-12-22)

### Gewijzigd
- De kleuren van de uitlegblokken staan nu ook in de grafiek, met een legende eronder: blauw is de meting van nu (vannacht, deze rit, deze week), groen het vlak waar je wil zitten (jouw normaal, goed), oranje de grens om op te letten, grijs de gemeten waarden. Hartslagzones: groen rustig, grijs stevig, oranje zwaar.
- Rusthartslag krijgt een groen vlak (normaal ±3 slagen) en een oranje lijn op +5; slaapscore en Body Battery een groen vlak en een oranje grens (60 en 50). Bij rit en loop een stippellijn op het gemiddelde van je vorige sessies.
- De overige tegels onder een groot cijfer zien er hetzelfde uit als gewone tegels (zelfde cijfergrootte, status, lijntje en zin); op gsm in het gewone raster van twee.
- Nog kleinere, lichtere ⓘ-knop, met een raakvlak van 26 px.
- Duidelijkere zinnen als alles in orde is (in plaats van 'Geen actie nodig').
- Leesbare grafieklabels op gsm.

## 0.2.40 (2026-12-22)

### Gewijzigd
- Kleinere, lichtere ⓘ-knoppen.
- Duidelijkere opbouw in de uitleg: de naam van het cijfer als kop, elk blok met een vette kop en een gekleurd streepje (blauw: hoe sta je ervoor, groen: wat doe je best, grijs: wat meet dit cijfer, oranje: waar let je op). De achtergrondblokken staan in een lichtere tekstkleur dan de twee blokken die over vandaag gaan.

## 0.2.39 (2026-12-21)

### Gewijzigd
- De ⓘ opent geen venster meer op de voorgrond. Het cijfer wordt groot op de plaats waar het staat, met de grote grafiek en daaronder vier blokken uitleg: hoe sta je ervoor, wat doe je best, wat meet dit cijfer, waar let je op. De andere cijfers van de kaart staan er klein en naast elkaar onder; het kruisje of dezelfde ⓘ maakt het weer klein.
  - Herstel en 'Deze rit/loopsessie': de gekozen tegel bovenaan, de andere tegels in één rij eronder.
  - Belasting: groot op de plaats van het cijfer of van de meter.
  - Hartslagzones op de ritkaart: groot in 'Deze rit' eronder (de ritkaart heeft een vaste hoogte).
- Uitleg in eenvoudiger taal (HRV, belasting, verhouding, Body Battery).
- Overal dezelfde binnenruimte in de kaarten (24 px, op gsm 20 px), zodat tekst niet meer tegen de rand staat.
- Slijtage in de onderdeeltips houdt alleen zijn zin; de tip is te klein voor een grote uitleg.

## 0.2.38 (2026-12-21)

### Gewijzigd
- De ⓘ bij een cijfer opent nu een venster met dat cijfer van dichtbij: de waarde, wat je ermee doet, een grote grafiek en daaronder wat het nu betekent en wat je kan doen. 'Wat is het' en 'Waar let je op' klap je open als je ze wil lezen. Op gsm schuift het venster van onderen op.
  - Herstel: verloop van 14 nachten met je normaal als vlak (HRV) of lijnen (rusthartslag, slaap, Body Battery).
  - Belasting: belasting per dag over 4 weken, deze week in blauw.
  - Rit en loop: snelheid, tempo of hartslag over je vorige sessies met ongeveer dezelfde afstand.
  - Hartslagzones als balken per zone; slijtage als voortgangsbalk.
- Het vaste uitlegpaneel onder de tegels is weg.

## 0.2.37 (2026-12-21)

### Gewijzigd
- Geen kaarten meer in kaarten. Tegels zijn vlakken binnen hun kaart, gescheiden door dunne lijnen (Herstel, Deze rit/loopsessie); het uitlegpaneel is een deel van de kaart in plaats van een kader erin.
- Lichaam bestaat uit twee hele blokken: Herstel bevat nu ook Jouw bereik en de hartslagzones (op gsm achter één knop), Belasting deze week is één geheel met cijfer en verloop, de verhouding, en de opmerkingen, gescheiden door lijnen.

## 0.2.36 (2026-12-21)

### Toegevoegd
- Duiding bij de cijfers (`lib/insight.js`): onder een cijfer staat in één zin wat je ermee doet, als dat iets toevoegt; de ⓘ opent wat het betekent, wat je kan doen, wat het is en waar je op let.
  - Herstel: HRV, rusthartslag, slaapscore en Body Battery, tegenover je eigen normaal (het bereik van Garmin, anders je eigen gemiddelde vanaf 7 nachten), met dagen op rij.
  - Belasting: de laatste 7 dagen en de verhouding met je gewone week (vier banden: lichter, geleidelijk, snel, te snel).
  - Rit en loop: snelheid of tempo, hartslag, trap- of pasfrequentie, paslengte, vermogen, hoogtemeters, afstand per hartslag en de tijd per hartslagzone. De uitleg bij de zones opent onder de ritkaart in 'Deze rit'.
  - Materiaal: slijtage in de onderdeeltips.
  - Vandaag: de samenvatting van herstel en belasting zegt meteen wat je vandaag doet.
- Overal de vermelding dat het trainingsadvies is, geen medisch advies.

## 0.2.35 (2026-12-21)

### Toegevoegd
- Online-modus in de frontend, standaard uit (ADR 0009). Alleen een build met `VITE_RIDEBASE_ONLINE=1` (`npx vite build --mode online`) bevat hem; de lokale app is ongewijzigd en bevat geen Auth0-code.
  - Inloggen via Auth0 met Google, Apple of e-mail; alle pagina's behalve `/login` vragen een sessie.
  - Pagina Account: gegevens downloaden (export), uitloggen, account wissen na het typen van WISSEN.
  - Tokens alleen in het geheugen, refresh tokens met rotatie, PKCE; na het inloggen alleen terug naar interne paden.
- Backend `server/` 0.1.0 (Auth0-tokencontrole, MySQL, isolatie per gebruiker, auditlog).

### Beveiliging
- Ontwikkelafhankelijkheden bijgewerkt (vite 6.4.6, cross-spawn, semver): `npm audit` geeft 0.
- Drie lagen tegen gelekte geheimen: `.gitignore`, pre-commit-hook, gitleaks op GitHub.

## 0.2.34 (2026-12-06)

### Gewijzigd
- Ritkaart: elke fiets is even groot als de 3D-racefiets. De getekende fietsen (tijdrit- en aerofiets) zijn 20% groter en staan op dezelfde plaats; cadans en vermogen blijven onderaan op hun vaste hoogte. In Materiaal blijft de maat zoals ze was.

## 0.2.33 (2026-11-17)

### Gewijzigd
- Ritkaart: de stippellijnen naar cadans en vermogen staan er altijd. Zonder meting tonen ze "–" met "niet gemeten", zachter van kleur. De cadans komt nu ook uit de samenvatting van Garmin als de rit geen eigen stromen heeft.

## 0.2.32 (2026-11-17)

### Gewijzigd
- 3D-fiets: de stippellijnen naar cadans en vermogen zijn terug en vertrekken van de trapas en het pedaal van het 3D-model; ze bewegen mee als de fiets draait.

## 0.2.31 (2026-11-16)

### Gewijzigd
- 3D-fiets 20% groter, iets naar rechts en omlaag; het canvas is groter dan de tekening, zodat zadel en wielen niet aan de rand worden afgesneden. De getekende grondlijn en spiegeling vallen weg; de 3D-fiets heeft haar eigen schaduw.
- 3D-fiets glad: vloeiende normalen (randen tot 75° lopen over), gewogen normalen op het frame, onderverdeelde vork, stuur en kleine delen, minder vereenvoudiging (2,9 MB).
- Standaard is een fiets een racefiets: zolang je het type niet zelf kiest (`look.type_set`), toont de ritkaart de 3D-racefiets. Kies je in Materiaal een type, dan geldt dat.

## 0.2.30 (2026-11-16)

### Toegevoegd
- Race- en aerofiets in echte 3D op de ritkaart (three.js, pas geladen bij zo'n rit). Model van een racefiets zonder merktekens, omgezet uit Blender (ketting ingekort tot de kettinglijn, zware delen vereenvoudigd, 1,4 MB). In rust staat de fiets van opzij precies waar de tekening stond; over de kaart draait ze een kwartslag naar je toe en rollen de wielen. Frame en stuurlint in de kleuren van je fiets. De aanklikbare onderdelen blijven werken en schuiven mee met het model; bij een open kaartje of inzoomen staat de fiets stil en zoomt het 3D-beeld mee. De tijdritfiets blijft getekend (het model heeft geen aerobars of schijfwiel). Zonder WebGL, bij een fout of na 8 s blijft de tekening.

### Gewijzigd
- Fietskaart en loopkaart zijn op een breed scherm exact even hoog: vaste hoogte voor tekening en cijfers, en de kop houdt altijd plaats voor de rij fietsknoppen.

## 0.2.29 (2026-11-15)

### Gewijzigd
- Menubalk compacter: Vernieuwen is een pictogram (draait tijdens het laden; tekst blijft voor schermlezers en als tooltip). De koppeling toont kort "Garmin" met groene stip als alles in orde is; is er iets te doen, dan blijft de volledige tekst staan ("Garmin koppelen", "Alleen lezen").

## 0.2.28 (2026-11-15)

### Gewijzigd
- De menubalk staat op elke pagina op dezelfde plaats: merk, menu, Vernieuwen en koppeling. De periode (van–tot) staat nu in de paginakop van Training en Sync, de enige pagina's waar ze iets verandert; op gsm als knop naast de titel die het formulier openklapt.
- Het menu gaat pas naar een eigen rij onder 920 px (was 1020 px), en dan op elke pagina gelijk.
- Geen verticale lijn meer over de fiets of de schoenen bij het bewegen over de grafiek; de cursor staat alleen in de grafiek.

## 0.2.27 (2026-11-15)

### Gewijzigd
- Logo en naam in de menubalk zijn één link naar Vandaag (met focusrand en hover).
- Loopkaart: de getekende schoenen flitsen niet meer even op voor de 3D-schoenen verschijnen. Tijdens het laden staat de tekening uit, de 3D-schoenen komen zacht in beeld; lukt 3D niet (of niet binnen 8 s), dan komt de tekening terug.
- Gsm: de kerncijfers houden hun oorspronkelijke maat (14 px waarde, 12,5 px label); de verkleining geldt enkel vanaf tablet, zodat de verhouding van de kaart op gsm niet wijzigt.

## 0.2.26 (2026-11-15)

### Gewijzigd
- Ritkaart en loopkaart tonen dezelfde drie kerncijfers: duur en afstand, gemiddelde snelheid (fietsen) of gemiddeld tempo (lopen), gemiddelde hartslag.
- Kerncijfers 20% kleiner en overal even groot (basis: duur · afstand), zonder afbreken; het label eronder kleiner en zachter, zodat de waarde voorgaat.

## 0.2.25 (2026-11-15)

### Beveiliging (maatregelen volgens SOC 2, zie docs/security/soc2.md)
- Verloop en rondes per activiteit (hartslag over de tijd) staan versleuteld op schijf (Fernet: AES-128-CBC + HMAC-SHA256), één bestand per activiteit in `activity/`. De sleutel zit in de sleutelbos van het besturingssysteem (Windows Referentiebeheer), apart van de gegevens; zonder sleutelbos in een bestand dat alleen de eigenaar mag lezen. Een gewijzigd bestand wordt niet vertrouwd maar opnieuw opgehaald.
- Oude leesbare caches (`splits_cache.json`, `details/`) worden bij het starten versleuteld overgezet en gewist.
- Bewaartermijn: verloop en rondes ouder dan 730 dagen worden bij het starten gewist (`RIDEBASE_RETENTION_DAYS`).
- Strikte Content-Security-Policy: alleen eigen scripts, stijlen, lettertypes en beelden. Lettertypes (Urbanist, Geist Mono) zijn nu zelf gehost: geen verzoek meer naar Google.
- Kaart "Beveiliging" op Sync: versleuteling, bewaartermijn, auditlog, netwerk en externe verzoeken, elk met status in woorden. `GET /api/security` geeft dezelfde stand.
- `SECURITY.md`: hoe een kwetsbaarheid te melden. `npm run audit` voor de frontend.
- Versienummer in de code klopt weer met het pakket (stond op 0.2.4), met een test.
- Vereist mywhoosh-sync 0.2.11 (auditlog, beveiligingskoppen), `cryptography` en `keyring`.

### Gewijzigd
- Loopschoenen 20% groter op de loopkaart; de V staat wat dieper en meer naar rechts, zodat niets buiten de kaart valt.

## 0.2.24 (2026-11-15)

### Gewijzigd
- Loopkaart op een breed scherm: de schoenen staan groter (camera dichterbij) en krijgen 5/11 van de breedte, de cijfers 6/11. Tempo staat nu bij de kerncijfers; hartslag en tempo staan niet meer dubbel onderaan de tekening.
- Eén schoen gaat open, welke je ook aanwijst: het is hetzelfde model. De linker schuift naar het midden en opent, de labels staan rechts ernaast en lopen niet meer buiten de kaart; de rechter vervaagt.
- Activiteiten uit Garmin krijgen op de ritkaart ook het verloop (hartslag en hoogte), uit hetzelfde verloop als de details; hooguit 90 balken. Een vlakke sessie toont geen hoogte en geen "0 hm".

## 0.2.23 (2026-11-15)

### Toegevoegd
- Loopschoenen in echte 3D (three.js, pas geladen bij een loopsessie): één schoenmodel zonder merktekens, links zoals het is en rechts gespiegeld, van alle kanten gerenderd met licht, randlicht en schaduw op de kaart. Rust → V over de kaart → over één schoen schuiven bovenkant, tussenzool en loopzool uit elkaar, met labels; de andere schoen vervaagt. Kleuren uit je schoeninstellingen. Zonder WebGL of bij een laadfout blijft de tekening staan. Toetsenbord: tab naar de schoen opent ze; minder beweging: geen animatie.
- Sessiedetails: kaart "Verloop" met een grafiek zoals op de ritkaart: tempo of snelheid als balken (hoger is sneller), hartslag als lijn, hoogte als vlak, het gemiddelde als stippellijn. Het zwaarste en het makkelijkste stuk liggen als band in de grafiek. Daaronder wat het verloop zegt, met de gemiddelden erbij: zwaarste en makkelijkste km (tempo, hartslag, klim of afdaling), of de hartslag opliep bij hetzelfde tempo, en hoe gelijkmatig het tempo was (met negatieve split). Bewegen, tikken of pijltjes tonen de waarden.
- `GET /api/activity/details?id=`: het verloop van een Garmin-activiteit, één keer opgehaald en per activiteit bewaard.

### Gewijzigd
- De tegels tonen gemiddelden: tempo, hartslag, pasfrequentie en paslengte (bij een rit: vermogen of hoogtemeters). Afstand per hartslag is geen tegel meer maar een zin eronder, alleen als er een vergelijking is. De lijst toont de totalen (afstand, tijd, max. hartslag, energie).
- "Tempo per km" verschijnt alleen nog als het verloop er niet is.
- Vereist mywhoosh-sync 0.2.10.

## 0.2.22 (2026-11-15)

### Gewijzigd
- Opengeklapte loopschoen met meer diepte: de lagen zweven achter elkaar in één schuine blik van boven; hogere lagen komen dichter (groter, verdere schaduw), lagere zakken weg (donkerder). Ze openen na elkaar met een korte overshoot. De hielkuip verdwijnt tijdens het openen, zodat ze niet los blijft hangen.
- Het paar staat in de V iets kleiner en lager, zodat de opengeklapte bovenkant niet tegen de rand van de kaart komt.

## 0.2.21 (2026-11-15)

### Gewijzigd
- Sessiedetails opgebouwd zoals Lichaam: links "Deze rit/loopsessie" met vier tegels (tempo of snelheid, hartslag, afstand per hartslag, pas- of trapfrequentie), elk met de status in woorden tegenover je vorige gelijkaardige sessies en een lijntje van dat verloop; daaronder de overige cijfers als lijst. Dan "Tempo per km" als staven zoals de belastingsgrafiek, met de waarde boven elke staaf. Rechts "Materiaal" als lijst zoals Aandacht, met slijtage en advies.
- Loopschoenen met meer diepte in beweging: bij het draaien naar de V kantelt elke schoen in perspectief naar je toe en terug, met een lichtstreep over bovenkant en zool; zolang je op een schoen staat, beweegt hij zacht in 3D. Onderdelen openen met kanteling en schaduw. Geen beweging bij "minder beweging".

## 0.2.20 (2026-11-15)

### Toegevoegd
- Details onder de ritkaart (Training): tempo per km of km/u, tijd per km, tijd in beweging, hoogtemeters, max. hartslag, pas- of trapfrequentie, paslengte en energie, voor zover het toestel ze meet.
- Rondes uit Garmin (bij lopen per km) als balken, met de snelste en traagste ronde en de hartslag per ronde. Eén keer opgehaald en bewaard.
- Vergelijking met je vorige gelijkaardige sessies (zelfde sport, binnen of buiten, afstand ±35%): sneller of trager, hartslag, afstand per hartslag, en een kleine lijn over die sessies.
- Materiaal van de sessie met vervangadvies: de schoen, of de meest versleten onderdelen van de fiets, met km tegenover de grens en een geschatte datum.
- Eigen kleuren per loopschoen (zool, bovenkant, accent); de tekening en het icoon volgen ze.

### Opgelost
- Een loopbandsessie telde als buiten bij het kiezen van de fiets- of binnen/buiten-regel aan de kant van de app.

## 0.2.19 (2026-11-15)

### Gewijzigd
- Geen strik meer op de loopschoenen: de veters eindigen bovenaan in een rechte brug tussen de eerste twee oogjes.

## 0.2.18 (2026-11-15)

### Gewijzigd
- Veters, oogjes en strik hoger op de wreef, gecentreerd op de bovenkant van de schoen in plaats van op de zijkant.

## 0.2.17 (2026-11-15)

### Gewijzigd
- Veters als platte, geweven linten: licht gebogen over de tong, smaller bij de oogjes, met schaduw, donkere zijkant, glans en weefstreep. Strik met platte lussen en hangende uiteinden. Versterkte oogjes met donker gat.
- Tong met gevoerde dikte, verloop, glansrand, lusje en schaduw waar hij onder de rijg duikt.
- Meer diepte: vormschaduw op de middenvoet, glans op de neus, voering die naar binnen donkerder wordt, dikkere kraag met schaduw, schaduw van de bovenkant op de zool, donkerdere onderkant van de zool, sterkere slagschaduw en een schaduw op de grond in rust.

## 0.2.16 (2026-11-15)

### Gewijzigd
- Loopschoenen in twee stappen: in rust staan ze naast elkaar (links plat, rechts met de hiel omhoog). Hover op de tekening brengt ze traag (1,2 s) naar de V; pas hover op één schoen opent die in onderdelen, één voor één (loopzool, binnenzool, bovenkant), waarna de labels verschijnen.

## 0.2.15 (2026-11-15)

### Gewijzigd
- Loopschoenen opnieuw getekend en als paar in een V geplaatst: hielen boven, neuzen samen onderaan. Rondere neus, hielkuip, gelaagde tussenzool met plaat en golvende overgang, scherper licht en schaduw.
- Hover of focus op een schoen schuift de onderdelen uit elkaar (bovenkant, binnenzool, tussenzool, loopzool) met wat Ridebase erover weet: merk en model, sinds wanneer, km tegenover de grens, km buiten en op de loopband. De andere schoen vaagt weg. Ook bereikbaar met het toetsenbord; zonder beweging bij "minder beweging".
- Schoenen hebben nu optioneel een merk en model.

## 0.2.14 (2026-11-13)

### Gewijzigd
- Loopsessie op de ritkaart: een getekend paar loopschoenen in plaats van één omtrek. Eigen ontwerp (geen merk of logo) met een dikke, gebogen tussenzool en een slanke gebreide bovenkant, in driekwartzicht. De ene schoen staat plat, de andere met de hiel omhoog en de punt op de grond.
- Kleuren in drie blokken (zool, bovenkant, accent), per paar twee verschillende combinaties. Elke schoen krijgt vaste kleuren, ook in Materiaal.
- Op de tekening staat nu het gemiddelde tempo (min/km) in plaats van duur en afstand, die al in de tegels staan.

## 0.2.13 (2026-11-10)

### Intern
- Stijlregels van de ritkaart opgeruimd: één blok per schermbreedte (tablet, breed, middenbreedte) in plaats van zes elkaar overschrijvende blokken; Garmin-status en verloop elk op één plaats. Leesbaarheidswaarden staan nu in de basisregels. Ongebruikte regels van de oude strook (`.strip`, `.readout`, `#strip-mid`, `.altband`, `.shoes-empty`) weg. Ongeveer 220 regels CSS minder.
- Gecontroleerd met de berekende stijl en positie van elk element op Vandaag, Training en Materiaal, licht en donker, op 6 breedtes: geen zichtbare verschillen.

## 0.2.12 (2026-11-10)

### Gewijzigd
- Ritkaart leesbaarder op kobalt: labels in de cijfertegels groter (12,5 px) en met meer contrast, ook bij de as, de zones en de fietskeuze.
- Tussen 960 en 1200 px schermbreedte staan de hartslagzones over de volle breedte en de fietskeuze eronder, zodat niets overlapt.

## 0.2.11 (2026-11-10)

### Gewijzigd
- Materiaal zonder fietsen en schoenen: twee gelijke kaarten naast elkaar, elk met een stippelcontour van wat ontbreekt, uitleg, hoeveel er in Garmin gevonden is en één knop.
- Alle weken: één aanduiding voor de gekozen rit (lichte achtergrond en een balkje links); de week zelf krijgt geen blauwe rand meer. De huidige week heeft het label "deze week".

## 0.2.10 (2026-11-10)

### Gewijzigd
- Vermogen en hoogte in één grafiek: het hoogteprofiel ligt als vlak achter de balken en als lijn erover, dezelfde tijdas en cursor.
- Ritkaart lager: de indeling met alles naast de fiets geldt nu vanaf 960 px schermbreedte (was 1100), de hartslagzones liggen horizontaal (7 x 4 bolletjes) en het grote getal is kleiner.

## 0.2.9 (2026-11-10)

### Toegevoegd
- Loopschoenen bij Materiaal: km per schoen uit je loopsessies in Garmin, apart voor buiten en de loopband, met slijtage tegenover een grens (standaard 700 km) en een geschatte vervangdatum. Schoenen uit Garmin overnemen met één klik.
- Ritkaart van een loopsessie: schoen kiezen, met buiten of loopband en de km van die schoen.

### Gewijzigd
- Bewaren van fietsen laat schoenen ongemoeid en omgekeerd.
- Vraagt mywhoosh-sync 0.2.8 (`shoe_gear`).

## 0.2.8 (2026-11-10)

### Gewijzigd
- Ritkaart over de volle breedte is compacter: de fiets blijft op beperkte maat en het grote getal is kleiner. Op een breed scherm (vanaf 1100 px) staat de kaart in twee gelijke helften: links de fiets, rechts verticaal gecentreerd de belasting, duur en hartslag, het verloop, de hartslagzones en de fietskeuze. De kaart wordt daardoor lager en evenwichtiger. De weekstrook op Training is lager.
- Garmin-status op de ritkaart is één wit teken bovenaan naast de pijlen: vinkje (staat erin), kruisje (niet), uitroepteken (erin maar zonder belasting). De knop "Naar Garmin sturen" staat ernaast en verschijnt alleen bij een kruisje. Het label onder het grote getal zegt enkel nog "belasting" of "geschatte belasting".
- Verloop over de rit is interactief: bewegen, tikken of pijltjestoetsen tonen tijd, vermogen, hartslag en hoogte op dat moment, en de fiets volgt mee. De balken lopen van het rustigste tot het zwaarste stuk, zodat verschillen zichtbaar zijn; een stippellijn toont het gemiddelde, en boven de balken staat het hoogteprofiel als de rit heuvels had. De uitleg van oranje verschijnt pas in de tooltip. Vraagt mywhoosh-sync 0.2.7.
- Vandaag: dezelfde brede ritkaart, met Aandacht eronder in plaats van ernaast. De vier tegels blijven.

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
