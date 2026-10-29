# 0004 Hoe slijtage berekend wordt

- Status: regels aanvaard; getallen zijn een aanname
- Herkomst: gemengd, zie per regel

## Regels

| Regel | Herkomst |
|---|---|
| Per onderdeel kies je of binnen, buiten of allebei meetelt. Banden tellen niet binnen, de cassette van de trainer alleen binnen. | Eigen beslissing |
| Alleen ritten tussen montage en vervanging tellen. Km bij montage tellen erbij. | Eigen beslissing |
| Weer telt mee: een natte buitenrit telt zwaarder voor aandrijving, remmen en banden. | Eigen beslissing |
| Een onderdeel heeft een grens in km en/of in maanden; de vroegste bepaalt de vervangdatum. | Voorstel |

## Werkwaarden (aanname)

| Waarde | Waar | Waarom deze waarde |
|---|---|---|
| Natte km tellen ×2 voor de ketting, ×2,5 remblokken, ×1,5 cassette en bladen, ×1,2 banden, pedalen en plaatjes | `WET` in `gear.py`, aanpasbaar via `wet_factors` in `gear.json` | Vuistregel, geen meting |
| Standaardgrenzen, bv. ketting 4000 km, achterband 3000 km of 36 maanden, voorband 4000 km of 36 maanden, cassette 12 000 km, remblokken 3000 km | `PART_TYPES` in `gear.py`, per onderdeel aanpasbaar | Gangbare richtwaarden voor wegfietsen |
| Tempo voor de vervangdatum: km van de laatste 8 weken | `compute()` | Volgt seizoenen zonder te springen op één week |
| "Bijna op": vanaf 80% van de grens of 30 dagen voor de vervangdatum | `compute()` | Tijd om een onderdeel te bestellen |
| Nat is: Garmin-weer met regen, motregen, buien, sneeuw, natte sneeuw, onweer of storm | `weather_from_json()` in de sync | Garmin geeft geen neerslaghoeveelheid |
| Garmin geeft de temperatuur in Fahrenheit | `weather_from_json()` in de sync | **Niet geverifieerd** met een echte account |

## Gevolgen

- De km zijn exact; de vervangdatum is een schatting. De interface toont daarom ook de slijtage-km en de grens.
- Toetsen: noteer bij elke vervanging de echte toestand (kettingmeter, slijtage-indicator) en stel `limit_km` en `wet_factors` bij.
