# Gegevensregels: Ridebase

Laatst bijgewerkt: 2026-12-14 · Aanleiding: start van de vaste set

Alle gegevens staan op de eigen computer, in de gegevensmap (`M2G_HOME`, standaard `~/.mywhoosh-sync`). Er is geen verwerker: geen hosting, geen analytics, geen telemetrie.

| Gegeven | Categorie | Doel | Bewaartermijn | Waar | Versleuteld |
|---|---|---|---|---|---|
| Verloop per activiteit (hartslag, vermogen, cadans, snelheid) | Gevoelig, art. 9 AVG | Grafiek "Verloop", zwaarste en lichtste stuk | 730 dagen (`RIDEBASE_RETENTION_DAYS`), gewist bij het starten | Gegevensmap, activiteitencache | ja (Fernet) |
| Rondes per activiteit | Gevoelig, art. 9 | Detailweergave | 730 dagen | Idem | ja |
| Activiteitenlijst uit Garmin (datum, duur, afstand, gemiddelden, trainingsbelasting) | Gevoelig, art. 9 | Overzichten, weekstrip | Niet blijvend: wordt opgevraagd, in het geheugen gehouden | Geheugen | n.v.t. |
| Lichaam: HRV, slaap, Body Battery, gewicht | Gevoelig, art. 9 | Herstelkaart, Lichaam | Niet blijvend: opgevraagd | Geheugen | n.v.t. |
| Materiaal: fietsen, schoenen, onderdelen, km, uiterlijk | Persoonsgegeven (licht) | Slijtage, ritkaart | Tot de gebruiker het verwijdert | Gegevensmap, JSON | nee |
| Koppeling activiteit → fiets of schoen | Persoonsgegeven (licht) | Km per onderdeel | Tot de gebruiker het verwijdert | Gegevensmap, JSON (`gear.py`) | nee |
| Weer per activiteit (temperatuur, wind; kan een weerstation of locatie bevatten [Likely]) | Persoonsgegeven (locatie) | Ritkaart | Onbeperkt | `weather_cache.json` | **nee (open)** |
| Beste vermogens uit FIT | Gevoelig, art. 9 [Likely] | Coach | Onbeperkt, opnieuw berekend bij wijziging | `power_bests.json` | **nee (open)** |
| FIT-archief en ledger (mywhoosh-sync) | Gevoelig, art. 9 | Upload, geen dubbels | Onbeperkt | `archive/`, `clean/`, `ledger.db` | **nee (open)** |
| Auditlog | Technisch, zonder persoonsgegevens | Wie wijzigde wat, geweigerde pogingen | Onbeperkt | Gegevensmap | nee, wel hashketen |
| Sleutel voor versleuteling | Technisch, geheim | Versleuteling | Zolang de gegevens bestaan | Sleutelbos van het besturingssysteem; terugval op een bestand | n.v.t. |

## Regels

- Geen persoonsgegevens in logs, in testfixtures of in de repo. Fixtures en de demoserver gebruiken verzonnen ritten.
- Gezondheidsgegevens die op schijf blijven, worden versleuteld. Wat nog niet versleuteld is, staat hierboven als open.
- Verwijderen: de gebruiker kan de gegevensmap wissen; materiaal per item in de app. Een knop "alles wissen" ontbreekt (open, verplicht bij een online versie).
- Bronnen: Garmin (lezen en uploaden), MyWhoosh (lezen). Elke bron levert alleen data van de eigen gebruiker. Strava-data mag volgens de Strava API-overeenkomst alleen aan die gebruiker zelf getoond worden; dat geldt ook voor een latere community-functie.

## Online-modus (server/ 0.1.0)

| Gegeven | Categorie | Doel | Bewaartermijn | Waar | Versleuteld |
|---|---|---|---|---|---|
| Auth0-id (`sub`) | Persoonsgegeven (pseudoniem) | Account koppelen | Tot het account gewist wordt | MySQL `users` | in rust bij de hoster (open) |
| Fietsen (naam, type, km) | Persoonsgegeven (licht) | Materiaal | Tot de gebruiker ze of het account wist | MySQL `bikes` | idem |
| Auditlog (tijd, intern id, actie, resultaat) | Technisch | Opvolging, misbruik | Nog te bepalen (open) | MySQL `audit_events` | idem |
| E-mail, naam, profielfoto | Persoonsgegeven | – | Niet bewaard door Ridebase; alleen bij Auth0 | Auth0 (EU-regio) | bij Auth0 |


AVG wordt de eerste verplichting: verwerkingsregister, rechtsgrond voor art. 9 (uitdrukkelijke toestemming), privacyverklaring, inzage, export en wissen per gebruiker, verwerkersovereenkomsten met hosting, hosting in de EU. Zie de launch-checklist.
