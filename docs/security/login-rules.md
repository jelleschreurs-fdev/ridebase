# Loginregels: Ridebase

Laatst bijgewerkt: 2026-12-14 · Aanleiding: start van de vaste set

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

## Bij een online versie (plan, nog niet gebouwd)

Gekozen richting, nog te bevestigen bij de bouw:

- **Inloggen en koppelen zijn twee stappen.** Een account maak je met Google (OIDC) of met e-mail en passkey, via een beheerde dienst (Auth0, Supabase Auth of vergelijkbaar). Garmin, Polar en andere bronnen koppel je daarna via OAuth.
- **Geen wachtwoorden zelf bewaren.** Passkey of magic link; MFA kan, verplicht voor beheerders.
- **Sessies:** cookie met `HttpOnly`, `Secure`, `SameSite=Lax`; ongeveer 30 dagen met rotatie; uitloggen trekt de sessie in op de server.
- **Rate limiting** op inloggen en herstel; lockout via de provider.
- **Rollen:** gebruiker, beheerder. Gebruikers zien alleen hun eigen data, tenzij ze iets expliciet delen.
- **Publieke routes:** alleen de landingspagina, de privacyverklaring en de inlogflow.
- **Bron-tokens** (Garmin, Polar) versleuteld per gebruiker, intrekbaar vanuit de app.
