"""Coach, stap 3: het model. Belasting en vorm, drempel (CP), herstelsignaal en opbouwgrens.

Puur rekenwerk, zonder server of Garmin. Elke functie geeft naast haar getal ook de redenen terug,
zodat de coach zijn voorstel kan uitleggen. Keuzes en bronnen: docs/coach-onderzoek in het project
(belasting 42/7 dagen, geen acuut:chronisch-verhouding, CP uit 2 à 20 min, HRV als trend tegenover
je eigen band, opbouwgrens met vangrails).
"""
from datetime import date, timedelta
from statistics import mean, pstdev

CTL_DAYS, ATL_DAYS = 42, 7
CP_MIN_S, CP_MAX_S = 120, 1200          # kortere inspanningen maken de schatting slechter (Nimmerichter 2020)
WPRIME_PLAUSIBLE = (8.0, 35.0)          # kJ; erbuiten zaten er waarschijnlijk geen echte maximale inspanningen in
CP_MAX_AGE = 42                          # dagen: oudere beste vermogens zeggen weinig over nu
RHR_UP = 3                               # bpm boven je normaal telt als verhoogd
RAMP_START, RAMP_CAP, RAMP_MIN = 3.0, 7.0, 2.0
RAMP_NOFEEL_STEP, RAMP_NOFEEL_WEEKS = 0.5, 3


# ---------- belasting en vorm ----------
def daily_loads(rows, d_from: date, d_to: date, estimate=None):
    """Belasting per dag: Garmin waar die er is, anders de schatting (apart bijgehouden).
    rows: {start: date|iso, load: float|None, est: float|None}."""
    days = {d_from + timedelta(days=i): {"load": 0.0, "est": 0.0} for i in range((d_to - d_from).days + 1)}
    for r in rows:
        d = r["start"] if isinstance(r["start"], date) else date.fromisoformat(str(r["start"])[:10])
        if d not in days:
            continue
        if r.get("load"):
            days[d]["load"] += r["load"]
        elif r.get("est"):
            days[d]["est"] += r["est"]
    return [{"date": d.isoformat(), **v} for d, v in sorted(days.items())]


def pmc(days, seed_days=14):
    """Fitheid (CTL, 42 d), vermoeidheid (ATL, 7 d) en vorm (TSB = gisteren CTL - ATL).
    Gestart op het gemiddelde van de eerste twee weken, zodat een korte historiek niet bij nul begint."""
    if not days:
        return []
    seed = mean(d["load"] + d["est"] for d in days[:seed_days])
    ctl = atl = seed
    out = []
    for d in days:
        tsb = ctl - atl
        load = d["load"] + d["est"]
        ctl += (load - ctl) / CTL_DAYS
        atl += (load - atl) / ATL_DAYS
        out.append({"date": d["date"], "load": round(load, 1), "ctl": round(ctl, 1), "atl": round(atl, 1), "tsb": round(tsb, 1)})
    return out


def warmed_up(days):
    """Pas na 42 dagen historiek is de fitheid betrouwbaar."""
    return len(days) >= CTL_DAYS


def weekly_ramp(series):
    """Stijging van de fitheid (CTL) over de laatste 7 dagen."""
    if len(series) < 8:
        return None
    return round(series[-1]["ctl"] - series[-8]["ctl"], 1)


def week_load_for_ramp(ctl, ramp):
    """Weekbelasting die de fitheid ongeveer `ramp` punten per week doet stijgen.
    Over een week schuift CTL ~15% (1 - (41/42)^7) naar de dagbelasting toe."""
    k = 1 - (1 - 1 / CTL_DAYS) ** 7
    return round(7 * (ctl + ramp / k))


# ---------- drempel ----------
def merge_bests(sources, today: date, days=90):
    """Beste vermogen per duur over alle ritten van de laatste `days` dagen.
    sources: {date: date|iso, best: {seconden: watt}}. Geeft {s: (watt, datum)}."""
    since = today - timedelta(days=days)
    out = {}
    for s in sources:
        d = s["date"] if isinstance(s["date"], date) else date.fromisoformat(str(s["date"])[:10])
        if d < since or not s.get("best"):
            continue
        for t, w in s["best"].items():
            t = int(t)
            if w and (t not in out or w > out[t][0]):
                out[t] = (w, d)
    # Wie 20 min 232 W reed, reed ook 3 min minstens 232 W. Bronnen meten niet allemaal dezelfde duren
    # (Garmin 5 en 10 min, eigen bestanden 3, 7 en 12 min), dus de curve wordt dalend gemaakt.
    best_after = None
    for t in sorted(out, reverse=True):
        if best_after and best_after[0] > out[t][0]:
            out[t] = best_after
        best_after = out[t]
    return out


def estimate_cp(bests, today: date):
    """CP en W' uit P = W'/t + CP over 2 à 20 min, met een betrouwbaarheid en de reden ervan."""
    pts = sorted((t, w, d) for t, (w, d) in bests.items() if CP_MIN_S <= t <= CP_MAX_S)
    if len(pts) < 3:
        return {"cp": None, "confidence": "geen",
                "reasons": ["Te weinig inspanningen tussen 2 en 20 minuten om je drempel te schatten."]}
    xs, ys = [1 / t for t, _, _ in pts], [w for _, w, _ in pts]
    mx, my = mean(xs), mean(ys)
    sxx = sum((x - mx) ** 2 for x in xs)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True)) / sxx if sxx else 0
    cp, wprime = my - slope * mx, slope / 1000
    reasons, conf = [], "redelijk"
    if cp <= 0 or wprime <= 0:
        return {"cp": None, "confidence": "geen", "reasons": ["Je beste vermogens vormen geen bruikbare curve."]}
    lo, hi = WPRIME_PLAUSIBLE
    if not lo <= wprime <= hi:
        conf = "laag"
        reasons.append(f"Je reserve boven de drempel (W′ {wprime:.1f} kJ) is onwaarschijnlijk; "
                       "er zaten waarschijnlijk geen echte maximale inspanningen van 3 à 12 minuten in je ritten.")
    oldest = max((today - d).days for _, _, d in pts)
    if oldest > CP_MAX_AGE:
        conf = "laag"
        reasons.append(f"Een deel van je beste vermogens is {oldest} dagen oud.")
    if conf == "redelijk":
        reasons.append(f"Geschat uit {len(pts)} beste vermogens tussen 2 en 20 minuten van de laatste 90 dagen.")
    return {"cp": round(cp), "w_prime_kj": round(wprime, 1), "confidence": conf, "reasons": reasons,
            "points": [{"s": t, "w": w, "date": d.isoformat()} for t, w, d in pts]}


def power_zones(cp):
    """Vermogenszones uit CP (ondergrenzen in watt): herstel, duur, tempo, drempel, VO2max."""
    if not cp:
        return None
    return [{"zone": n, "from": round(cp * f)} for n, f in
            (("Herstel", 0), ("Duur", .56), ("Tempo", .76), ("Drempel", .91), ("VO2max", 1.06))]


# ---------- herstel ----------
def _band(values, garmin_low=None, garmin_high=None):
    if garmin_low and garmin_high:
        return garmin_low, garmin_high, "Garmin"
    v = [x for x in values if x]
    if len(v) < 14:
        return None, None, None
    m, s = mean(v), pstdev(v)
    return m - s, m + s, "eigen"


def recovery_signal(health, today: date | None = None):
    """Dagsignaal uit HRV-trend (3 dagen) tegenover je band en rusthartslag tegenover je normaal.
    'ok', 'let_op' (één signaal) of 'rust' (beide). Eén slechte nacht verandert niets."""
    if not health:
        return {"state": "onbekend", "reasons": ["Geen herstelgegevens van Garmin."]}
    last3 = health[-3:]
    hrv3 = [h.get("hrv") for h in last3 if h.get("hrv")]
    lo, hi, src = _band([h.get("hrv") for h in health[:-3]], health[-1].get("hrv_low"), health[-1].get("hrv_high"))
    rhr_base = [h.get("rhr") for h in health[:-3] if h.get("rhr")]
    rhr3 = [h.get("rhr") for h in last3 if h.get("rhr")]
    flags, reasons = 0, []
    if hrv3 and lo is not None:
        avg = mean(hrv3)
        if avg < lo:
            flags += 1
            reasons.append(f"HRV de laatste 3 nachten gemiddeld {avg:.0f} ms, onder je band ({lo:.0f}–{hi:.0f}, {src}).")
        else:
            reasons.append(f"HRV binnen je band ({avg:.0f} ms).")
    elif not hrv3:
        reasons.append("Geen HRV de laatste nachten.")
    if len(rhr_base) >= 7 and rhr3:
        base, now = mean(rhr_base), mean(rhr3)
        if now >= base + RHR_UP:
            flags += 1
            reasons.append(f"Rusthartslag {now:.0f}, {now - base:.0f} slagen boven je normaal ({base:.0f}).")
        else:
            reasons.append(f"Rusthartslag normaal ({now:.0f}).")
    state = "rust" if flags >= 2 else "let_op" if flags == 1 else "ok"
    return {"state": state, "reasons": reasons}


# ---------- opbouwgrens ----------
def ramp_limit(weeks):
    """Persoonlijke opbouwgrens (CTL-punten per week) uit voorbije weken, oudste eerst.
    Per week: rides, feel_n (ritten met gevoel), harder_n (ervaren zwaarder dan gepland),
    out_of_band_days (herstel buiten band), sick (bool), completed (geplande sessies gehaald).
    Geeft de grens en per week de reden, zodat elke verschuiving uit te leggen is."""
    limit, nofeel_streak, log = RAMP_START, 0, []
    for w in weeks:
        rides = w.get("rides", 0)
        feel = w.get("feel_n", 0)
        metrics_ok = w.get("out_of_band_days", 0) < 2
        completed = w.get("completed", rides > 0)
        if w.get("sick") or w.get("harder_n", 0) >= 2:
            limit, why = max(RAMP_MIN, limit - 1), "zwaarder ervaren dan gepland of ziek gemeld: omlaag"
            nofeel_streak = 0
        elif not metrics_ok:
            why = "herstel meerdere dagen buiten je band: gelijk"
        elif not rides:
            why = "geen ritten: gelijk"
        elif feel * 2 >= rides:
            nofeel_streak = 0
            if completed and not w.get("harder_n"):
                limit, why = min(RAMP_CAP, limit + 1), "sessies gelukt, gevoel en metingen in orde: omhoog"
            else:
                why = "niet alles gelukt of zwaarder ervaren: gelijk"
        else:
            if completed and nofeel_streak < RAMP_NOFEEL_WEEKS:
                nofeel_streak += 1
                limit, why = min(RAMP_CAP, limit + RAMP_NOFEEL_STEP), "geen gevoel, wel metingen in orde: klein stapje omhoog"
            else:
                why = "te lang zonder gevoel: gelijk tot je weer een gevoel ingeeft"
        log.append({"week": w.get("week"), "limit": limit, "why": why})
    return {"limit": limit, "log": log}
