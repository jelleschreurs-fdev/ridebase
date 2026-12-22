# Ridebase — werkafspraken

## Herbruikbaar eerst (vaste regel)
- Schrijf nieuwe UI als herbruikbare component; herschrijf bestaande code naar een component zodra ze op een tweede plek nodig is.
- Herhaalde markup → component in `web/src/components/` die via props wordt gevoed en met `v-for` over data loopt (voorbeeld: `MetricTile.vue`).
- Herhaalde logica (berekeningen, opmaak, grafiekpaden) → functie in `web/src/lib/` met een test in `web/tests/`.
- Stijl hoort bij de component (eigen klassenaam-prefix, bv. `mt-`), niet verspreid over losse overrides.
- Geen kopieën met kleine verschillen: maak het verschil een prop.
- Zie bij een wijziging een duplicaat: meld het en stel de samenvoeging voor.

## Beveiliging
- Zie `docs/security/` (5 bestanden). Geheimen alleen in `.env`; de pre-commit hook in `.githooks/` blokkeert de rest.
