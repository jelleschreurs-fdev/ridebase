"""ridebase: de volledige tool. Eigen opdrachten hier, de rest gaat door naar mywhoosh-sync.

  ridebase                      app starten (standaard)
  ridebase gear-import f.json   fietsen en onderdelen overnemen
  ridebase coach                wat de coach vandaag weet: belasting, vorm, drempel, herstel
  ridebase daemon               app + automatisch ophalen en uploaden (Docker, server)
  ridebase <sync-opdracht>      bv. login, key, mywhoosh-login, sync, schedule, status
"""
import json
import sys

from m2g import cli as sync_cli

from . import app


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    if argv[:1] == ["gear-import"]:
        from m2g import envfile
        from . import gear
        envfile.load()
        if len(argv) < 2:
            sys.exit("Gebruik: ridebase gear-import fietsen.json")
        cfg = gear.import_bikes(json.loads(open(argv[1], encoding="utf-8").read()))
        print("Fietsen:", ", ".join(b["name"] for b in cfg["bikes"]), "- herlaad de app.")
        return
    if argv[:1] == ["coach"]:
        from m2g import envfile, garmin
        from m2g.ledger import Ledger
        from . import coach_data
        envfile.load()
        s = coach_data.snapshot(garmin.make_backend(), Ledger())
        (coach_data.paths.HOME / "coach.json").write_text(json.dumps(s, indent=2, ensure_ascii=False, default=str))
        try:  # Windows-console of omleiding naar een bestand: geen cp1252-fout op tekens als W′
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
        print(coach_data.text(s))
        return
    # app en daemon: zelfde server als de sync, met de routes en frontend van Ridebase erbij
    app.register()
    sync_cli.main(argv)


if __name__ == "__main__":
    main()
