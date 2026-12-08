"""Generate one date-indexed public-holiday file per supported year."""

import argparse
from collections import defaultdict
import json
from pathlib import Path

import holidays
import pycountry


def write_json(path, data):
    path.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first_year", type=int)
    parser.add_argument("last_year", type=int)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    if not 1900 <= args.first_year <= args.last_year <= 2099:
        parser.error("Provide an ascending year range between 1900 and 2099.")

    root = args.root.resolve()
    output = root / "public" / "holidays"
    output.mkdir(parents=True, exist_ok=True)
    (root / "app").mkdir(parents=True, exist_ok=True)
    years = list(range(args.first_year, args.last_year + 1))
    supported = holidays.list_supported_countries(include_aliases=False)
    countries = {
        country.alpha_2: country.numeric
        for country in pycountry.countries
        if country.alpha_2 in supported
    }

    for year in years:
        dates = defaultdict(dict)
        for code in countries:
            calendar = holidays.country_holidays(code, years=year, language="en_US")
            for date in calendar:
                if date.year == year:
                    dates[date.isoformat()][code] = calendar.get_list(date)
        write_json(output / f"{year}.json", dates)

    write_json(root / "app" / "holiday-index.json", {"years": years, "countries": countries})
    print(f"Generated {len(years)} years of public holidays across {len(countries)} countries and territories.")


if __name__ == "__main__":
    main()
