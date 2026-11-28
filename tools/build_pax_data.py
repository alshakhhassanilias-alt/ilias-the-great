"""Export the map and the historical start scenarios for the Pax-style browser edition (pax/)."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.sim.engine import create_world  # noqa: E402
from app.world.geo import get_geo  # noqa: E402
from app.world.ideologies import get_ideology  # noqa: E402
from app.world.scenario import list_scenarios  # noqa: E402


def main(out: str) -> None:
    g = get_geo()
    earth = {pid: p for pid, p in g.provinces.items() if p.get("body", "earth") == "earth"}
    data = {"provinces": {pid: [p["name"], p["country"]] for pid, p in earth.items()},
            "modern": {k: v["name"] for k, v in g.countries.items()}, "scenarios": []}
    for sc in list_scenarios():
        if sc["kind"] != "historical":
            continue
        s = create_world(sc["id"], 1, {})
        owner = {pid: p["owner"] for pid, p in s["provinces"].items() if pid in earth and p["owner"]}
        used = set(owner.values())
        countries = {}
        for t, c in s["countries"].items():
            if not c["alive"] or t not in used:
                continue
            countries[t] = {"name": c["name"], "adj": c["adj"], "color": c["color"], "gov": c["gov"],
                            "ideology": get_ideology(s, c["ideology"])["name"], "overlord": c.get("overlord"),
                            "capital": c.get("capital")}
        data["scenarios"].append({"id": sc["id"], "name": sc["name"], "year": sc["year"], "month": sc["month"], "desc": sc["desc"],
                                  "background": s["meta"].get("world_background") or "", "countries": countries, "owner": owner})
    Path(out).write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False))
    print(out, Path(out).stat().st_size // 1024, "KB", [(x["id"], len(x["countries"])) for x in data["scenarios"]])


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "pax" / "data.json"))
