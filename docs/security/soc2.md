# SOC 2 voor Ridebase en mywhoosh-sync

Stand op 15 november 2026, Ridebase 0.2.25 en mywhoosh-sync 0.2.11.

## Kort

SOC 2 is geen eigenschap van software. Het is een verklaring van een onafhankelijke auditor (een CPA-firma, volgens de normen van het AICPA) dat een **organisatie** haar systemen beheerst volgens de Trust Services Criteria. Een app kan dus niet "SOC 2-compliant" zijn; een organisatie die de app als dienst aanbiedt, kan wel een SOC 2-rapport krijgen.

Voor Ridebase vandaag is een audit niet nodig: de app draait lokaal, voor één gebruiker, zonder klanten en zonder gehoste dienst. Wat wel zinvol is: de technische maatregelen die SOC 2 verwacht nu al in de software bouwen, zodat een latere audit vooral over processen gaat. Dat is wat in deze versie gebeurd is.

Wat in België eerder telt dan SOC 2 is de **AVG (GDPR)**. Hartslag en andere gezondheidsgegevens zijn een bijzondere categorie (art. 9). Zodra anderen Ridebase gebruiken, is de AVG de eerste verplichting.

## Wanneer SOC 2 wel relevant wordt

- Ridebase wordt een gehoste dienst (cloud) voor anderen, en zakelijke klanten vragen een rapport.
- Volgorde: maatregelen invoeren → **Type I** (ontwerp van de maatregelen op één moment) → **Type II** (werking over een observatieperiode van 3 tot 12 maanden).
- Kost: auditor plus een tool voor bewijsverzameling (Vanta, Drata, Secureframe) loopt doorgaans op tot enkele tienduizenden euro per jaar. Dat is een inschatting, geen offerte.

## Matrix: criteria, maatregel, stand

Legende: **aanwezig** = was er al · **nieuw** = ingebouwd in deze versie · **open** = nog te doen · **n.v.t.** = niet van toepassing zolang de app lokaal en persoonlijk is.

| Criterium | Maatregel | Stand | Bewijs |
|---|---|---|---|
| CC6.1 Logische toegang | Server luistert enkel op 127.0.0.1; andere hostnamen geweigerd (DNS-rebinding) | aanwezig | `m2g/server.py` `_host_ok`, `M2G_BIND` |
| CC6.1 Logische toegang | Wijzigingen enkel met eigen header `X-M2G` (CSRF) | aanwezig | `do_POST`, test `test_app_serves_frontend_and_gear_api` |
| CC6.1 Versleuteling in rust | Verloop en rondes per activiteit versleuteld (Fernet: AES-128-CBC + HMAC-SHA256); gewijzigde bestanden worden niet vertrouwd | nieuw | `ridebase/secure.py`, `ridebase/activity.py`, tests |
| CC6.1 Sleutelbeheer | Sleutel in de sleutelbos van het besturingssysteem (Windows Referentiebeheer, macOS Sleutelhanger), apart van de gegevens; terugval op een bestand met melding | nieuw | `secure._load_key`, kaart Beveiliging |
| CC6.1 Geheimen | Inloggegevens alleen in `.env`, nooit in de repo; tokenbestanden alleen leesbaar voor de eigenaar (macOS/Linux) | aanwezig / nieuw | `.gitignore`, `paths.harden_secrets` |
| CC6.6 Grensbescherming | Beveiligingskoppen: strikte CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP | nieuw | `server.SECURITY_HEADERS`, `app.CSP`, test |
| CC6.6 Grensbescherming | POST groter dan 31 MB geweigerd vóór het lezen | nieuw | `server.MAX_BODY` |
| CC6.7 Overdracht | Geen externe verzoeken vanuit de browser: lettertypes en 3D-model lokaal gehost | nieuw | `@fontsource`, `public/models` |
| CC6.7 Overdracht | Verkeer naar Garmin en MyWhoosh enkel via HTTPS | aanwezig | `garmin.py`, `mywhoosh_cloud.py` |
| CC6.8 Ongewenste software | Afhankelijkheden vastgepind; `npm run audit` (0 kwetsbaarheden op 15/11/2026) | aanwezig / nieuw | `package-lock.json`, `package.json` |
| CC6.8 Ongewenste software | Python-afhankelijkheden scannen (`pip-audit`) bij elke release | open | |
| CC7.2 Monitoring | Auditlog met hashketen: start, elke wijziging, elke geweigerde poging; geen persoonsgegevens | nieuw | `m2g/audit.py`, test op manipulatie |
| CC7.2 Monitoring | Stand zichtbaar in de app (Sync → Beveiliging) | nieuw | `SecurityCard.vue`, `/api/security` |
| CC7.3–7.5 Incidenten | Procedure: wat te doen bij een gebroken auditlog of gelekt token | open | |
| CC8.1 Wijzigingsbeheer | Git, versie en changelog per wijziging, tests (pytest, vitest), lint, toegankelijkheidscontrole vóór elke release | aanwezig | `CHANGELOG.md`, tags |
| CC8.1 Wijzigingsbeheer | Versienummer in code en pakket gelijk, getest | nieuw | `test_version_matches_pyproject` |
| CC9.2 Leveranciers | Garmin en MyWhoosh: welke gegevens, waarom, met welke toegang | open | |
| A1.2 Beschikbaarheid | Back-up van de gegevensmap (`~/.mywhoosh-sync`) | open | |
| C1.1 Vertrouwelijkheid | Gezondheidscaches versleuteld | nieuw | zie CC6.1 |
| C1.2 Verwijdering | Bewaartermijn: verloop en rondes ouder dan 730 dagen gewist bij het starten (`RIDEBASE_RETENTION_DAYS`) | nieuw | `secure.purge`, test |
| C1.2 Verwijdering | Oude leesbare caches versleuteld overgezet en gewist | nieuw | `activity.migrate`, test |
| P (Privacy) | AVG: verwerkingsregister, toestemming, inzage en wissen per gebruiker | n.v.t. | wordt verplicht bij meerdere gebruikers |
| CC1–CC5 Organisatie | Beleid, rollen, risicoanalyse, opleiding, toegangsreview | n.v.t. | enkel bij een organisatie met een dienst |

## Wat nog niet versleuteld is

Eerlijk over de grenzen van deze versie:

- **FIT-archief** (`archive/`, `clean/`) en het **ledger** (`ledger.db`) van mywhoosh-sync bevatten ook hartslag en vermogen. Nog leesbaar.
- **Garmin-tokens** (`garmin_tokens/`) staan als bestanden in de gegevensmap. Beter: in de sleutelbos.
- **Auditlog** is manipulatiezichtbaar, niet manipulatiebestendig: wie de hele keten herschrijft, valt alleen op met een externe kopie van de laatste hash.

## Volgende stappen, in volgorde van waarde

1. Garmin- en MyWhoosh-tokens naar de sleutelbos (CC6.1).
2. FIT-archief en ledger versleutelen (C1.1).
3. `pip-audit` in de releasestap (CC6.8).
4. Back-up met versleuteling naar een tweede schijf (A1.2).
5. Korte incidentprocedure en leveranciersoverzicht (CC7.4, CC9.2).
6. Pas bij een gehoste dienst: AVG-dossier, dan SOC 2 Type I en II.
