# 0008 Mensgericht en toegankelijk ontwerp

- Status: Aanvaard (2026-10-29)
- Herkomst: Voorstel, na een kritische doorloop van de tool op vraag van de eigenaar

## Context

Een doorloop van alle schermen op computer en gsm, met het toetsenbord en met een automatische toegankelijkheidscontrole (axe), vond fouten en drempels: tekst die over de gsm-rand liep, een lege tabel tijdens het laden, verborgen navigatie op gsm, te weinig contrast, en handelingen die je niet kon terugdraaien.

## Beslissing

Deze principes gelden voor elk nieuw scherm:

1. **Elke handeling op één plek.** Uploaden gebeurt bij Sync, waar ook de controles staan. Elders verwijst een knop daarheen.
2. **Instellingen alleen waar ze iets doen.** De periode staat alleen op Training en Sync. Vandaag, Lichaam en Materiaal gaan altijd over nu.
3. **Herstellen boven waarschuwen.** Een onderdeel vervangen kun je 10 seconden ongedaan maken. Een bevestiging vraagt de tool alleen waar iets definitief verloren gaat: niet bewaarde wijzigingen sluiten, of een fiets met historiek verwijderen.
4. **Laden is geen leegte.** Zolang gegevens komen, zegt het scherm dat ze komen, en niet dat er niets is.
5. **Traag vertraagt niet de rest.** Materiaal (dat Garmin per fiets en per rit bevraagt) laadt apart van ritten en lichaam.
6. **Toegankelijk volgens WCAG 2.2 AA.** Tekstcontrast minstens 4,5:1, alles bereikbaar met het toetsenbord en met een zichtbare focus, focus gaat mee naar het detailpaneel en terug, rollen en labels kloppen voor schermlezers, minder beweging als het systeem dat vraagt.
7. **Geen informatie alleen in kleur.** Slijtage en status staan altijd ook als tekst.
8. **Gsm is een eigen indeling, geen verkleinde desktop.** Navigatie onderaan binnen bereik van de duim, één kolom, lijsten in plaats van tabellen, tikdoelen van minstens 44 px, dialogen schermvullend met de knoppen altijd in beeld, en geen tekst in de tekening die te klein wordt om te lezen. Alle regels voor gsm staan samen in `styles/mobile.css`.
9. **Op gsm eerst de kernvraag, de rest op vraag.** Elk scherm toont eerst één ding: Vandaag wat je moet doen, Training welke rit, Lichaam hoe je herstelt, Materiaal welke onderdelen aandacht vragen, Sync wat nog moet. Details (verloop, zones, fietskeuze, alle onderdelen, achtergrondwaarden, meldingen voor het uploaden) zitten achter een knop die zegt wat je krijgt. Wat een tegel al zegt, herhaalt de rest van het scherm niet. Eigen beslissing ("minder tonen, maar op de juiste momenten").

## Gevolgen

- De automatische controle (axe) geeft op alle schermen, het detailpaneel en beide dialogen geen fouten meer. Dat dekt niet alles: een echte test met een schermlezer en met gebruikers blijft nodig.
- Een nieuw scherm volgt deze lijst; wijken we af, dan komt dat in een nieuwe beslissing.
