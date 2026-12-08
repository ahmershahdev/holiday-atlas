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

    source = Path(__file__).resolve().parents[1]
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
    reference_file = Path("app/nationwide-references.json")
    references = json.loads((source / reference_file).read_text(encoding="utf-8"))
    partial_years = defaultdict(list)

    for year in years:
        dates = defaultdict(dict)
        for code in countries:
            calendar = holidays.country_holidays(code, years=year, language="en_US")
            days = [date for date in calendar if date.year == year]
            for date in days:
                dates[date.isoformat()][code] = calendar.get_list(date)
            reference = references.get(code, {})
            fallback = reference.get("fallback")
            if not days and fallback and year >= reference["fromYear"]:
                partial_years[code].append(year)
                for day, name in fallback.items():
                    dates[f"{year}-{day}"][code] = [name]
        write_json(output / f"{year}.json", dates)

    write_json(root / "app" / "holiday-index.json", {"years": years, "countries": countries, "partialYears": partial_years})
    if root != source:
        write_json(root / reference_file, references)
    print(f"Generated {len(years)} years of public holidays across {len(countries)} countries and territories.")


if __name__ == "__main__":
    main()
