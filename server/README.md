# Ridebase-server (online-modus)

Backend voor Ridebase als dienst voor meerdere gebruikers. Beslissingen: [ADR 0009](../docs/adr/0009-online-modus-auth0-en-eigen-backend.md). Regels: [docs/security](../docs/security/). De lokale app gebruikt deze map niet en blijft werken zoals voorheen.

**Stand 0.1.0:** skelet. Accounts via Auth0, fietsen per gebruiker, export en wissen van het account, auditlog met hashketen. Nog geen ritten, geen Garmin-koppeling, geen hosting. De frontend heeft een login en een accountpagina (online-modus); de overige pagina's lezen online nog geen data.

## Hoe het werkt

1. De gebruiker logt in bij Auth0 (Google, Apple of e-mail). Ridebase ziet nooit een wachtwoord.
2. De browser krijgt van Auth0 een toegangstoken en stuurt dat mee als `Authorization: Bearer …`.
3. De server controleert het token (handtekening via de JWKS van de tenant, issuer, audience, vervaldatum) en zoekt of maakt de gebruiker bij die Auth0-id. Er wordt geen e-mail of naam bewaard.
4. Alle data loopt via `UserData` (`repo.py`), die elke query op `user_id` filtert. Routes krijgen nooit een kale databasesessie.

| Route | Wat |
|---|---|
| `GET /health` | Publiek: draait de server |
| `GET /api/me` | Eigen account |
| `GET /api/me/export` | Alles wat over jou bewaard is (AVG: inzage) |
| `DELETE /api/me` | Account en alle data wissen (AVG: wissen) |
| `GET/POST /api/bikes`, `DELETE /api/bikes/{id}` | Eigen fietsen |

## Lokaal ontwikkelen

```powershell
cd H:\ridebase\server
py -m venv .venv
.venv\Scripts\activate
pip install -e .[dev]
pytest                     # 17 tests, zonder netwerk of database
copy .env.example .env     # en invullen, zie hieronder
docker compose up -d       # MySQL op 127.0.0.1:3307
alembic upgrade head       # tabellen aanmaken (leest DATABASE_URL uit de omgeving)
uvicorn ridebase_server.main:app --port 8800
```

`alembic` en `uvicorn` lezen de instellingen uit de omgeving. Zet ze in PowerShell met `Get-Content .env | ForEach-Object { if ($_ -match '^([^#=]+)=(.*)$') { Set-Item "env:$($matches[1])" $matches[2] } }`, of gebruik een `.env`-extensie in je editor.

Geen Docker? Je WAMP-MySQL kan ook: maak een database `ridebase` en een eigen gebruiker met rechten alleen op die database, en pas `DATABASE_URL` aan (poort 3306).

## Frontend in online-modus

```powershell
cd H:\ridebase\web
copy .env.online.example .env.online   # invullen: Auth0-domein, Client ID, audience, API-adres
npx vite --mode online                 # ontwikkelen op http://localhost:5173
npx vite build --mode online --outDir dist-online   # bouwen voor hosting
```

`.env.online` bevat alleen publieke waarden (ze komen in de browser terecht) en staat toch in `.gitignore`. Zet `RIDEBASE_ORIGINS=http://localhost:5173` in `server/.env`, zodat de server de frontend toelaat.

## Wat jij nog moet doen

Stappen in de interfaces van Auth0 en Apple zijn opgeschreven naar mijn kennis; menu's kunnen intussen anders heten [Likely].

### 1. Auth0-tenant (gratis)
1. Maak een account op auth0.com. Kies bij het aanmaken van de tenant de regio **EU**. Dat kan achteraf niet meer.
2. **Applications → APIs → Create API.** Naam `Ridebase API`, Identifier bv. `https://api.ridebase.be` (een naam, hoeft niet te bestaan), algoritme **RS256**. De Identifier is `AUTH0_AUDIENCE`.
3. **Applications → Applications → Create Application → Single Page Application.** Vul bij Allowed Callback URLs, Allowed Logout URLs en Allowed Web Origins `http://localhost:5173` in (later ook het echte domein). Zet onder Refresh Token **Rotation** aan.
4. Het tenantdomein (bv. `ridebase-xxxx.eu.auth0.com`) is `AUTH0_DOMAIN`. Bezorg me domein, audience en de Client ID van de SPA; die zijn niet geheim. De Client Secret heb ik niet nodig en hoort nergens in de repo.
5. Zet je eigen beheerdersaccount bij Auth0 op MFA (gebruikersmenu → profiel).

### 2. Google
1. Auth0 → **Authentication → Social → Google**. Om te testen werken de ontwikkelsleutels van Auth0.
2. Voor echte gebruikers: maak in Google Cloud Console een OAuth-client (type Web), met als redirect `https://<AUTH0_DOMAIN>/login/callback`, en vul Client ID en Secret in bij Auth0. Daarvoor vraagt Google een OAuth-toestemmingsscherm met app-naam en privacyverklaring.

### 3. Apple
1. Neem het **Apple Developer Program** (betalend, jaarlijks).
2. Maak in het developerportaal een **App ID** met Sign in with Apple, een **Services ID** (dat wordt de Client ID), en een **Key** met Sign in with Apple (download het `.p8`-bestand één keer, bewaar het veilig, niet in de repo).
3. Vul bij de Services ID als Return URL `https://<AUTH0_DOMAIN>/login/callback` in.
4. Auth0 → **Authentication → Social → Apple**: vul Services ID, Team ID, Key ID en de inhoud van het `.p8`-bestand in.

### 4. E-mail zonder wachtwoord
1. Auth0 → **Authentication → Passwordless → Email** aanzetten.
2. Let op: met de standaard inlogpagina van Auth0 (Universal Login) krijgt de gebruiker vermoedelijk een **eenmalige code** per mail in plaats van een klikbare link [Likely]. Veiligheid is gelijkwaardig. Laat me weten of de code goed is, of dat de link een vereiste is.
3. Voor echte gebruikers heeft Auth0 een eigen mailprovider nodig (bv. een SMTP-dienst in de EU); de ingebouwde is alleen om te testen [Likely].

### 5. Later, vóór de livegang
- Kies een hoster in de EU met beheerde MySQL en een plek voor de Python-app. Ik zet dan een vergelijking klaar.
- Privacyverklaring en toestemming voor gezondheidsgegevens (art. 9 AVG).
- Garmin Starter-aanvraag (publieke website en privacyverklaring nodig).
- De volledige lijst: [launch-checklist](../docs/security/launch-checklist.md).
