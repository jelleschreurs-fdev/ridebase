# 0003 Welke fiets bij een rit hoort

- Status: Aanvaard; koppeling via Strava nog niet gebouwd
- Herkomst: Eigen beslissing ("alles moet aan ritten gekoppeld worden, vanuit Garmin of Strava")

## Beslissing

Per rit, in deze volgorde:

1. **Zelf gekozen** in de ritkaart. Bewaard in `gear.json` onder `assign`, op de sleutel van de lokale rit of `g:<Garmin-id>`.
2. **De fiets die in Garmin aan de activiteit hangt.** Een fiets in Ridebase koppel je aan een fiets in Garmin (Uitrusting).
3. **De regel:** een rit binnen gaat naar de fiets met "gebruik ik binnen", een rit buiten naar de fiets met "gebruik ik buiten".

Binnen is: een virtuele rit, een rit uit MyWhoosh, of een Garmin-type met `indoor`, `virtual` of `trainer`.

Elke rit telt maar één keer: Garmin-activiteiten plus lokale ritten die niet in Garmin staan. Bestanden van een Garmin-toestel tellen alleen via Garmin.

## Gevolgen

- Wie twee fietsen buiten gebruikt, moet ze in Garmin koppelen of per rit kiezen. Anders gaat alles naar de eerste buitenfiets.
- **Open:** fietskeuze uit Strava is gevraagd maar niet gebouwd. Daarvoor is een Strava-koppeling nodig die er nog niet is.
