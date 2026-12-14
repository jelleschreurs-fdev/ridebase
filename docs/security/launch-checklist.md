# Launch-checklist: Ridebase

Laatst bijgewerkt: 2026-12-14 · Aanleiding: start van de vaste set

Twee soorten livegang: **release** (nieuwe lokale versie, zoals nu) en **online** (Ridebase als dienst voor anderen). Punten met "online" gelden alleen voor die tweede.

## Beveiliging
- [x] CSP, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP, CORP actief (`/api/security`)
- [x] Server luistert alleen op `127.0.0.1`
- [x] Wijzigende routes met host-check en `X-M2G`-header
- [ ] Test met kwaadaardige naam tegen XSS in `bikeArt.js` (T4)
- [ ] Garmin- en MyWhoosh-tokens in de sleutelbos (T1)
- [ ] **[blokkerend, online]** HTTPS, HSTS, geen poort zonder login bereikbaar

## Login
- [x] Geen geheimen in de repo of de geschiedenis (gecontroleerd bij de eerste publieke push)
- [ ] **[blokkerend, online]** Accounts via een beheerde provider, sessiecookies met `HttpOnly`/`Secure`/`SameSite`, rate limiting (login-rules.md)
- [ ] **[blokkerend, online]** Gebruikers kunnen elkaars data niet zien; getest met twee accounts

## Gegevens en AVG
- [x] Gezondheidscaches versleuteld, bewaartermijn 730 dagen
- [ ] FIT-archief en ledger versleuteld (T5)
- [ ] **[blokkerend, online]** Privacyverklaring, verwerkingsregister, uitdrukkelijke toestemming voor art. 9-gegevens
- [ ] **[blokkerend, online]** Export en "alles wissen" per gebruiker
- [ ] Cookiebanner: n.v.t. zolang er alleen functionele cookies zijn

## Afhankelijkheden en audit
- [x] `npm run audit` zonder kwetsbaarheden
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
- [ ] **[online]** Rollback van de database getest
