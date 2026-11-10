"""Coach: gegevens verzamelen voor het model (ritten, belasting, herstel, beste vermogens).

Het enige deel van de coach dat Garmin en bestanden aanraakt; het rekenwerk zit in coach.py.
"""
import json
from datetime import date, timedelta
from pathlib import Path

from m2g import body as bodymod
from m2g import paths
from m2g import plan as planmod

from . import coach

HISTORY_DAYS = 120          # genoeg om de fitheid (42 dagen) op te warmen
HEALTH_DAYS = 42
BESTS_CACHE = paths.HOME / "power_bests.json"
BEST_DURATIONS = (120, 180, 300, 420, 600, 720, 1200)


def _local_bests(rides):
    """Beste vermogens uit lokale FIT-bestanden, gecachet op pad + wijzigtijd (FIT lezen is traag)."""
    from m2g import probe
    try:
        cache = json.loads(BESTS_CACHE.read_text())
    except (OSError, ValueError):
        cache = {}
    out, dirty = [], False
    for r in rides:
        p = Path(r["path"])
        try:
            ck = f"{p}|{p.stat().st_mtime_ns}"
        except OSError:
            continue
        if ck not in cache:
            try:
                watts, _, has_power = probe._watts(p)
                cache[ck] = {str(k): v for k, v in probe.best_powers(watts, BEST_DURATIONS).items() if v} if has_power else {}
            except Exception:
                cache[ck] = {}
            dirty = True
        if cache[ck]:
            out.append({"date": r["start"].date(), "best": cache[ck]})
    if dirty:
        BESTS_CACHE.write_text(json.dumps(cache))
    return out


def snapshot(backend, ledger, today: date | None = None):
    """Alles wat de coach vandaag weet, met de redenen erbij."""
    today = today or date.today()
    d_from = today - timedelta(days=HISTORY_DAYS)
    p = planmod.build_plan(d_from, today, backend, ledger)
    rows = p["rows"]
    lpm = bodymod.load_per_minute([r["garmin"] for r in rows if r.get("garmin")])
    loads, sources = [], []
    for r in rows:
        g = r.get("garmin") or {}
        missing = r["kind"] == "local" and (r["state"] in bodymod.MISSING_STATES or r.get("verify") == "no_load")
        est = round(lpm * r["duration_s"] / 60) if missing and lpm and r.get("duration_s") else None
        loads.append({"start": r["start"], "load": g.get("training_load"), "est": est})
        if g.get("power_best"):
            sources.append({"date": str(r["start"])[:10], "best": g["power_best"]})
    local = [x for x in planmod.scan().values() if x.get("start") and x["start"].date() >= d_from]
    sources += _local_bests(local)

    days = coach.daily_loads(loads, d_from, today)
    series = coach.pmc(days)
    health = []
    reader = getattr(backend, "reader", None)
    if reader is not None and hasattr(reader, "health") and backend.connected():
        try:
            health = reader.health(today - timedelta(days=HEALTH_DAYS - 1), today)
        except Exception:
            health = []
    cp = coach.estimate_cp(coach.merge_bests(sources, today), today)
    now = series[-1] if series else None
    return {
        "date": today.isoformat(),
        "warmed_up": coach.warmed_up(days) and sum(d["load"] + d["est"] for d in days[:30]) > 0,
        "now": now,
        "ramp": coach.weekly_ramp(series),
        "series": series[-42:],
        "cp": cp,
        "zones": coach.power_zones(cp.get("cp")) if cp.get("confidence") != "geen" else None,
        "recovery": coach.recovery_signal(health),
        "estimated_rides": sum(1 for x in loads if x["est"]),
        "sources": {"activities": len(rows), "power_curves": len(sources), "health_days": len(health)},
    }


def text(s):
    """Leesbaar overzicht voor de terminal."""
    n = s["now"] or {}
    lines = [f"Coach {s['date']}" + ("" if s["warmed_up"] else "  (minder dan 42 dagen historiek: fitheid nog onzeker)"), ""]
    lines.append(f"Fitheid (CTL) {n.get('ctl')}  vermoeidheid (ATL) {n.get('atl')}  vorm (TSB) {n.get('tsb')}"
                 + (f"  opbouw laatste week {s['ramp']:+}" if s["ramp"] is not None else ""))
    lines.append(f"  waarvan geschat: {s['estimated_rides']} ritten die niet in Garmin staan")
    cp = s["cp"]
    lines.append("")
    lines.append(f"Drempel (CP): {cp['cp']} W, W′ {cp.get('w_prime_kj')} kJ, betrouwbaarheid {cp['confidence']}"
                 if cp.get("cp") else f"Drempel (CP): {cp['confidence']}")
    lines += [f"  {r}" for r in cp["reasons"]]
    for p in cp.get("points", []):
        lines.append(f"    {p['s'] // 60:>2} min {p['w']:>4} W  ({p['date']})")
    rec = s["recovery"]
    lines += ["", f"Herstel vandaag: {rec['state']}"] + [f"  {r}" for r in rec["reasons"]]
    lines += ["", "Laatste 14 dagen (belasting / CTL / ATL / TSB):"]
    for d in s["series"][-14:]:
        lines.append(f"  {d['date']}  {d['load']:>5}  {d['ctl']:>5}  {d['atl']:>5}  {d['tsb']:>6}")
    src = s["sources"]
    lines += ["", f"Bronnen: {src['activities']} activiteiten, {src['power_curves']} vermogenscurves, {src['health_days']} dagen herstel"]
    return "\n".join(lines)
