# Loginregels: Ridebase

Laatst bijgewerkt: 2026-12-21 · Aanleiding: login in de frontend (0.2.35)

## Vandaag: geen accounts

Ridebase heeft geen eigen login (ADR 0005 van mywhoosh-sync). Wie de poort op `127.0.0.1` kan bereiken, mag alles. Dat is aanvaardbaar zolang alleen de eigen computer erbij kan.

| Onderwerp | Stand |
|---|---|
| Authenticatie in de app | n.v.t.: één gebruiker, alleen lokaal |
| Publieke routes | Alle routes zijn open voor wie `127.0.0.1` bereikt; andere hostnamen worden geweigerd |
| Wijzigende routes | Vereisen de header `X-M2G: 1` en een toegestane `Host` |
| Rollen | n.v.t. |
| Sessies, cookies | Geen; de app zet geen cookies |
| Rate limiting | n.v.t. lokaal |

**Waarschuwing:** wie `M2G_ALLOWED_HOSTS` gebruikt om de app op het thuisnetwerk te openen, geeft iedereen op dat netwerk volledige toegang, ook tot de upload naar Garmin. Zonder login mag dat alleen op een vertrouwd netwerk.

## Logins naar buiten

| Dienst | Methode | Waar bewaard | Stand |
|---|---|---|---|
| Garmin lezen | Officiële Personal API-key | `.env` / `.env.local`; afgeleid token in `personal_token.json` (alleen eigenaar) | aanwezig |
| Garmin uploaden | Onofficiële login (python-garminconnect), MFA ondersteund | Tokens in `garmin_tokens/` | aanwezig; tokens nog niet in de sleutelbos (open) |
| MyWhoosh | Onofficiële app-API met e-mail en wachtwoord | `.env`; token in `mywhoosh_token.json` | aanwezig |

## Online-modus (skelet in `server/`, 0.1.0)

Gekozen in [ADR 0009](../adr/0009-online-modus-auth0-en-eigen-backend.md):

- **Inloggen en koppelen zijn twee stappen.** Een account maak je via Auth0 met Google, Apple of e-mail + magic link (alle drie vanaf de start). Backend in Python, database: beheerde MySQL in de EU. Garmin, Polar en andere bronnen koppel je daarna via OAuth.
- **Geen wachtwoorden zelf bewaren.** De backend controleert alleen Auth0-tokens (handtekening via JWKS, `iss`, `aud`, `exp`). MFA: niet in de gratis versie van Auth0; verplicht voor beheerders via Google of een betaalplan.
- **Isolatie:** elke query via `UserData` (`server/ridebase_server/repo.py`) met verplichte `user_id`; getest met twee accounts (`test_users_cannot_see_or_touch_each_others_data`). Vreemde data geeft 404, niet 403, zodat het bestaan ervan niet uitlekt.
- **Tokencontrole:** alleen RS256 met de sleutel uit de JWKS van de tenant; `alg: none`, HS256, verkeerde issuer of audience en verlopen tokens worden geweigerd (getest) en gelogd.
- **Sessies:** geen cookies op de eigen server. De frontend gebruikt de Auth0 SPA SDK: toegangstoken in het geheugen, refresh tokens met rotatie, uitloggen via Auth0. De API krijgt het token als `Authorization: Bearer`; daardoor is CSRF niet van toepassing, CORS staat alleen de ingestelde origins toe.
- **Frontend (0.2.35):** `@auth0/auth0-vue` met Universal Login en PKCE (S256); tokens in het geheugen (`cacheLocation: 'memory'`), refresh tokens met rotatie zonder iframe-terugval; alle routes behalve `/login` bewaakt, ook de eerste navigatie; na het inloggen alleen terug naar interne paden (geen open redirect); API-verzoeken zonder cookies (`credentials: 'omit'`). De online-code zit alleen in een online-build.
- **Rate limiting** op inloggen en herstel via Auth0; op de API zelf nog **open** (bij de hoster of een reverse proxy).
- **Rollen:** gebruiker, beheerder. Gebruikers zien alleen hun eigen data, tenzij ze iets expliciet delen.
- **Publieke routes:** alleen de landingspagina, de privacyverklaring en de inlogflow.
- **Bron-tokens** (Garmin, Polar) versleuteld per gebruiker, intrekbaar vanuit de app.
