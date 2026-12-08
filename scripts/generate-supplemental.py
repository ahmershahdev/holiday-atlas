"""Build the Australian state and exchange snapshots from Python Holidays."""

import argparse
import json
from pathlib import Path

import holidays


def entries(calendar, year, kind):
    return [
        {"date": day.isoformat(), "name": name, "kind": kind}
        for day in sorted(calendar)
        if day.year == year
        for name in calendar.get_list(day)
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    root = parser.parse_args().root.resolve()
    years = json.loads((root / "app" / "holiday-index.json").read_text(encoding="utf-8"))["years"]
    regions = ("ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA")
    markets = ("XNYS", "XNAS", "XLON")
    data = {}
    for region in regions:
        data[region] = {
            year: entries(holidays.country_holidays("AU", subdiv=region, years=year, language="en_AU"), year, "holiday")
            for year in years
        }

    for market in markets:
        data[market] = {}
        for year in years:
            closed = entries(holidays.financial_holidays(market, years=year, categories="public"), year, "closed")
            early = entries(holidays.financial_holidays(market, years=year, categories="half_day"), year, "early")
            data[market][year] = sorted(closed + early, key=lambda event: (event["date"], event["kind"], event["name"]))

    (root / "app" / "supplemental-calendars.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
