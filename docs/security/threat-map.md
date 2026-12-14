# Dreigingskaart: Ridebase

Laatst bijgewerkt: 2026-12-14 · Aanleiding: start van de vaste set

## Overzicht

```mermaid
flowchart LR
  B[Browser op dezelfde pc] -- "127.0.0.1, X-M2G" --> S[Server m2g + Ridebase]
  W[Andere website] -. "geweigerd: Host/CSRF" .-> S
  S -- HTTPS --> G[Garmin Personal API]
  S -- "HTTPS, onofficieel" --> GU[Garmin upload]
  S -- "HTTPS, onofficieel" --> M[MyWhoosh]
  S --> D[(Gegevensmap: caches, FIT, ledger, tokens, auditlog)]
  K[(Sleutelbos OS)] --> S
```

Vertrouwensgrenzen: tussen de browser en de server (host-check en CSRF-header), tussen de server en het internet (HTTPS), en tussen de server en de schijf (versleuteling, deels).

Belangrijkste assets: Garmin- en MyWhoosh-tokens (toegang tot het account, ook uploaden), gezondheidsgegevens, het Garmin-account zelf.

## Dreigingen

Gesorteerd op risico.

| # | Dreiging (STRIDE) | Waar | Kans | Impact | Maatregel | Stand |
|---|---|---|---|---|---|---|
| T1 | Diefstal van tokens van de schijf (I) | `garmin_tokens/`, `mywhoosh_token.json` | midden | hoog | Bestanden alleen leesbaar voor de eigenaar (macOS/Linux); naar de sleutelbos | aanwezig / **open** |
| T2 | Iemand op het thuisnetwerk uploadt of wijzigt (S, T) | `M2G_ALLOWED_HOSTS` gezet | laag | hoog | Standaard alleen `127.0.0.1`; waarschuwing in de README | aanwezig |
| T3 | Garmin blokkeert het account door de onofficiële login (D) | Upload | midden [Likely] | midden | Lezen via de officiële Personal API; upload kan wegvallen zonder dat de rest stopt; handmatige modus `to_upload/` | aanwezig |
| T4 | XSS via een naam uit Garmin of een fietsnaam in `v-html` (T, E) | `bikeArt.js`, `BikeStage.vue` | laag | midden | `esc()` op alle tekst; CSP zonder inline scripts | aanwezig; **test met kwaadaardige naam open** |
| T5 | Leesbare gezondheidsgegevens op schijf (I) | FIT-archief, ledger, `power_bests.json`, `weather_cache.json` | midden | midden | Verloop en rondes versleuteld; de rest nog niet | **open** |
| T6 | Kwaadaardige afhankelijkheid (T, E) | npm, PyPI | laag | hoog | Vastgepind, `npm audit` | aanwezig; `pip-audit` **open** |
| T7 | CSRF of DNS-rebinding vanuit een andere website (S) | POST-routes | laag | hoog | `Host`-check, `X-M2G`-header | aanwezig |
| T8 | Manipulatie van caches (T) | Activiteitencache | laag | laag | Fernet met HMAC: gewijzigde bestanden worden niet vertrouwd | aanwezig |
| T9 | Ontkennen van wijzigingen (R) | Auditlog | laag | laag | Hashketen; zonder externe kopie van de laatste hash niet bestendig | aanwezig, deels |
| T10 | Verlies van gegevens (D) | Gegevensmap | midden | midden | Back-up | **open** |

## Bij een online versie

Nieuwe toegangspunten: internet, accounts, OAuth-callbacks, gedeelde community-data. Dan opnieuw opstellen, met als hoogste risico's: overname van accounts, lekken tussen gebruikers (de ene gebruiker ziet de data van een andere) en misbruik van bron-tokens.
