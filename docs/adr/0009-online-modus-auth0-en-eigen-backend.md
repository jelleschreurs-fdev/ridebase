# 0009 Online-modus met Auth0 en een eigen backend

- Status: Voorgesteld (2026-12-14), bouw wacht op akkoord over de punten onder "Open"
- Herkomst: Keuze van de eigenaar (Auth0, eigen backend, MySQL), na een veiligheidscheck

## Context

Ridebase moet op termijn een gratis platform voor anderen worden. Vandaag draait het lokaal zonder accounts (ADR 0005 van mywhoosh-sync). De eigenaar wil de backend zelf beheren en kunnen opvolgen.

## Beslissing

1. **Twee modi.** Lokaal blijft zoals het is: geen login. De online-modus staat standaard uit en heeft een eigen configuratie.
2. **Inloggen via Auth0**, met Google, Apple en e-mail + magic link. Ridebase bewaart geen wachtwoorden en controleert alleen de tokens van Auth0 (JWT, handtekening via JWKS, `iss`, `aud`, `exp`).
3. **Eigen backend met MySQL** voor gebruikers, materiaal, activiteiten en koppelingen. De database is nooit publiek bereikbaar.
4. **Inloggen en koppelen zijn twee stappen.** Na de login koppelt de gebruiker Garmin via OAuth (Garmin Connect Developer Program, Starter). Bron-tokens worden per gebruiker versleuteld opgeslagen en zijn intrekbaar.
5. **Isolatie tussen gebruikers in de code.** MySQL heeft geen row-level security. Daarom loopt elke query via één datalaag die `user_id` verplicht meegeeft, met tests waarin gebruiker A de data van gebruiker B probeert te lezen.
6. **Eigen auditlog in de backend.** De gratis versie van Auth0 bewaart logs maar 1 dag; logins, koppelingen, exports en verwijderingen worden dus ook in de backend gelogd, zonder gezondheidsgegevens.

## Gevolgen

- De beheerder is verantwoordelijk voor patchen, back-ups, versleuteling in rust en monitoring van de backend en de database.
- Gezondheidsgegevens van anderen vallen onder art. 9 AVG: uitdrukkelijke toestemming, hosting in de EU, export en wissen per gebruiker vóór de livegang.
- De gratis versie van Auth0 heeft geen MFA via Auth0 zelf. Google en Apple hebben hun eigen MFA; de magic link is zo sterk als de mailbox. Een beheerdersaccount krijgt MFA via de provider (Google) of via een betaalplan.
- Inloggen met Apple vraagt een Apple Developer-account, dat jaarlijks betalend is [Likely].

## Open

- Hosting en regio (EU): beheerde MySQL of een eigen server.
- Taal en framework van de backend (voorstel: Python, zelfde stack als vandaag).
- Garmin Starter-aanvraag: vraagt een publieke website en een privacyverklaring; de aanvraag doet de eigenaar zelf.
