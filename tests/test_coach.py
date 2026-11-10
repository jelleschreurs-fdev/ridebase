"""Coachmodel: belasting en vorm, drempel, herstel en opbouwgrens."""
from datetime import date, timedelta

from ridebase import coach

T = date(2026, 11, 10)


def test_pmc_constant_load_settles_and_tsb_follows():
    days = [{"date": (T - timedelta(days=i)).isoformat(), "load": 50.0, "est": 0.0} for i in range(120, -1, -1)]
    s = coach.pmc(days)
    assert abs(s[-1]["ctl"] - 50) < 0.1 and abs(s[-1]["atl"] - 50) < 0.1 and abs(s[-1]["tsb"]) < 0.1
    assert coach.warmed_up(days)


def test_daily_loads_keep_estimates_apart_and_pmc_counts_them():
    rows = [{"start": "2026-11-09T17:00:00", "load": None, "est": 49},
            {"start": T - timedelta(days=1), "load": 20, "est": None},
            {"start": "2026-01-01", "load": 999}]
    d = coach.daily_loads(rows, T - timedelta(days=6), T)
    assert d[-2] == {"date": "2026-11-09", "load": 20.0, "est": 49.0} and len(d) == 7
    assert coach.pmc(d)[-1]["load"] == 0 and coach.pmc(d)[-2]["load"] == 69


def test_ramp_and_week_target():
    s = [{"ctl": 40 + i * 0.5} for i in range(10)]
    assert coach.weekly_ramp(s) == 3.5
    # bij CTL 50 en +3 per week: ongeveer 7 * (50 + 19.5)
    assert 480 <= coach.week_load_for_ramp(50, 3) <= 490
    assert coach.week_load_for_ramp(50, 0) == 350


def test_cp_from_good_curve_is_reasonable():
    cp, wp = 230, 18000
    src = [{"date": T - timedelta(days=5), "best": {t: round(wp / t + cp) for t in (60, 180, 300, 720, 1200)}}]
    est = coach.estimate_cp(coach.merge_bests(src, T), T)
    assert est["confidence"] == "redelijk" and abs(est["cp"] - cp) <= 3 and abs(est["w_prime_kj"] - 18) < 1
    assert all(p["s"] >= 120 for p in est["points"])          # de 60 s doet niet mee
    assert coach.power_zones(est["cp"])[3]["from"] == round(est["cp"] * .91)


def test_cp_without_max_efforts_is_flagged_low():
    # Teach zijn eigen lokale ritten: 217/211/205/200 W over 3/7/12/20 min
    src = [{"date": T - timedelta(days=3), "best": {"180": 217, "420": 211, "720": 205, "1200": 200}}]
    est = coach.estimate_cp(coach.merge_bests(src, T), T)
    assert est["confidence"] == "laag" and "maximale inspanningen" in est["reasons"][0]


def test_cp_old_or_missing_data():
    old = [{"date": T - timedelta(days=70), "best": {t: round(18000 / t + 230) for t in (180, 420, 720)}}]
    assert coach.estimate_cp(coach.merge_bests(old, T), T)["confidence"] == "laag"
    assert coach.estimate_cp(coach.merge_bests(old, T, days=30), T)["confidence"] == "geen"
    best = coach.merge_bests([{"date": T, "best": {300: 250}}, {"date": T, "best": {300: 260}}], T)
    assert best[300][0] == 260


def _health(n=28, hrv=60, rhr=50, last=None, low=52, high=68):
    h = [{"date": str(i), "hrv": hrv, "rhr": rhr, "hrv_low": low, "hrv_high": high} for i in range(n)]
    for i, (v, r) in enumerate(last or []):
        h[-len(last) + i].update(hrv=v, rhr=r)
    return h


def test_recovery_needs_a_trend_not_one_night():
    assert coach.recovery_signal(_health(last=[(60, 50), (60, 50), (40, 50)]))["state"] == "ok"
    s = coach.recovery_signal(_health(last=[(45, 50), (46, 50), (44, 50)]))
    assert s["state"] == "let_op" and "onder je band" in s["reasons"][0]
    assert coach.recovery_signal(_health(last=[(45, 54), (46, 54), (44, 55)]))["state"] == "rust"
    assert coach.recovery_signal([])["state"] == "onbekend"


def test_recovery_falls_back_to_own_band():
    h = _health(low=None, high=None)
    for i, x in enumerate(h):
        x["hrv"] = 60 + (i % 5) - 2
    h[-3:] = [{**x, "hrv": 40} for x in h[-3:]]
    s = coach.recovery_signal(h)
    assert s["state"] == "let_op" and "eigen" in s["reasons"][0]


def test_ramp_limit_rules():
    up = {"rides": 3, "feel_n": 3, "completed": True}
    r = coach.ramp_limit([up, up])
    assert r["limit"] == 5
    r = coach.ramp_limit([up, {"rides": 3, "feel_n": 3, "harder_n": 2}])
    assert r["limit"] == 3 and "omlaag" in r["log"][-1]["why"]
    nofeel = {"rides": 3, "feel_n": 0, "completed": True}
    r = coach.ramp_limit([nofeel] * 5)
    assert r["limit"] == 4.5 and "te lang zonder gevoel" in r["log"][-1]["why"]
    r = coach.ramp_limit([up] * 10)
    assert r["limit"] == coach.RAMP_CAP
    r = coach.ramp_limit([{"rides": 3, "feel_n": 3, "out_of_band_days": 3}])
    assert r["limit"] == coach.RAMP_START


def test_mixed_sources_give_a_falling_curve():
    # echte situatie: Garmin meet 2/5/10/20 min, eigen bestanden 3/7/12 min
    src = [{"date": T - timedelta(days=20), "best": {"120": 316, "300": 247, "600": 241, "1200": 232}},
           {"date": T - timedelta(days=2), "best": {"180": 217, "420": 211, "720": 205}}]
    b = coach.merge_bests(src, T)
    assert [b[t][0] for t in sorted(b)] == [316, 247, 247, 241, 241, 232, 232]
    assert b[180][1] == T - timedelta(days=20)          # datum van de rit die de waarde echt haalde
    est = coach.estimate_cp(b, T)
    assert 215 <= est["cp"] <= 235
