# Launch-checklist: Ridebase

Laatst bijgewerkt: 2026-12-21 · Aanleiding: login in de frontend (0.2.35)

Twee soorten livegang: **release** (nieuwe lokale versie, zoals nu) en **online** (Ridebase als dienst voor anderen). Punten met "online" gelden alleen voor die tweede.

## Beveiliging
- [x] CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP actief (`/api/security`)
- [x] Server luistert alleen op `127.0.0.1`
- [x] Wijzigende routes met host-check en `X-M2G`-header
- [ ] Test met kwaadaardige naam tegen XSS in `bikeArt.js` (T4)
- [ ] Garmin- en MyWhoosh-tokens in de sleutelbos (T1)
- [ ] **[blokkerend, online]** HTTPS, HSTS, geen poort zonder login bereikbaar
- [ ] **[blokkerend, online]** CSP van de gehoste frontend: `connect-src` alleen naar het Auth0-domein en de API, `frame-ancestors 'none'`

## Login
- [x] Geen geheimen in de repo of de geschiedenis (gecontroleerd bij de eerste publieke push)
- [x] Accounts via Auth0, tokencontrole getest (server/ 0.1.0)
- [ ] **[blokkerend, online]** Rate limiting op de API (hoster of reverse proxy)
- [x] Gebruikers kunnen elkaars data niet zien; getest met twee accounts (server/ 0.1.0)

## Gegevens en AVG
- [x] Gezondheidscaches versleuteld, bewaartermijn 730 dagen
- [ ] FIT-archief en ledger versleuteld (T5)
- [ ] **[blokkerend, online]** Privacyverklaring, verwerkingsregister, uitdrukkelijke toestemming voor art. 9-gegevens
- [x] Export en "alles wissen" per gebruiker in de API (`/api/me/export`, `DELETE /api/me`)
- [x] Export en wissen ook in de interface (pagina Account, 0.2.35)
- [ ] Cookiebanner: n.v.t. zolang er alleen functionele cookies zijn

## Afhankelijkheden en audit
- [x] `npm audit` zonder kwetsbaarheden, ook in ontwikkelafhankelijkheden (0.2.35)
- [ ] `pip-audit` in de releasestap (S10)
- [x] Tests groen: vitest, pytest, eslint, ruff
- [ ] CodeRabbit-review op de wijziging

## Back-up en herstel
- [ ] Versleutelde back-up van de gegevensmap, herstel één keer getest (T10)

## Monitoring en fouten
- [x] Auditlog met hashketen, zichtbaar in Sync → Beveiliging
- [ ] Korte incidentprocedure: gelekt token, gebroken auditlog (soc2.md, CC7.3–7.5)

## Domein, HTTPS en DNS
- [ ] n.v.t. lokaal; **[blokkerend, online]** domein, certificaat, DNS

## Toegankelijkheid (WCAG 2.2 AA basis)
- [x] Toegankelijkheidscontrole vóór elke release (bestaand proces)
- [ ] Hotspots en 3D-weergave met toetsenbord en schermlezer nagelopen

## Rollback
- [x] Vorige versie terugzetten via git-tag en installatiepakket
- [x] Migraties met Alembic, upgrade en downgrade getest op SQLite
- [ ] **[online]** Migraties en rollback getest op MySQL
