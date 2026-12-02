import csv
import re
from decimal import Decimal
from pathlib import Path


PROJECT_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = PROJECT_DIR / "data" / "raw"
OUTPUT = PROJECT_DIR / "public" / "data" / "country-vices.csv"

COUNTRY_ALIASES = {
    "Ivory Coast": "CIV",
    "Republic of the Congo": "COG",
    "Timor-Leste": "TLS",
    "Puerto Rico": "PRI",
    "Taiwan": "TWN",
}

GAMBLING_MARKETS = {"Sports Betting", "Casinos & casino games", "Lottery & bingo"}
LAST_GAMBLING_YEAR = 2025  # export includes projections from 2026 onward


def read_csv(filename):
    with (RAW_DIR / filename).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def load_owid(filename, indicator, value_column, unit):
    observations = []
    country_codes = {}
    for row in read_csv(filename):
        code = row["Code"].strip()
        # skip regions and other aggregates, such as OWID_WRL
        if not re.fullmatch(r"[A-Z]{3}", code):
            continue

        country_codes[row["Entity"].strip()] = code
        value = row[value_column].strip()
        if value:
            observations.append((code, indicator, int(row["Year"]), Decimal(value), unit))

    return observations, country_codes


def load_gambling(country_codes):
    max_by_country_year = {}
    seen_markets = set()
    unmatched = set()

    for row in read_csv("gambling.csv"):
        if row["Chart"] != "User Penetration Comparison" or row["Market"] not in GAMBLING_MARKETS:
            continue

        name = row["Name"].strip()
        code = country_codes.get(name)
        if code is None:
            unmatched.add(name)
            continue

        market_key = (code, row["Market"])
        if market_key in seen_markets:
            raise ValueError(f"Duplicate gambling market for {code}: {row['Market']}")
        seen_markets.add(market_key)

        # turn year columns into rows, keep the largest category for each year
        for column, raw_value in row.items():
            if not column.isdigit() or int(column) > LAST_GAMBLING_YEAR:
                continue
            raw_value = raw_value.strip()
            if not raw_value:
                continue

            key = (code, int(column))
            value = Decimal(raw_value)
            max_by_country_year[key] = max(value, max_by_country_year.get(key, value))

    if unmatched:
        raise ValueError(f"Add country aliases for: {', '.join(sorted(unmatched))}")

    return [
        (code, "gambling", year, value, "percent")
        for (code, year), value in max_by_country_year.items()
    ]


def main():
    alcohol, alcohol_codes = load_owid(
        "alcohol.csv", "alcohol", "Alcohol consumption", "liters of pure alcohol per person aged 15+"
    )
    smoking, smoking_codes = load_owid(
        "smoking.csv", "smoking", "Share of adults who smoke or use tobacco (age-standardized)", "percent"
    )
    country_codes = {**alcohol_codes, **smoking_codes, **COUNTRY_ALIASES}
    gambling = load_gambling(country_codes)

    rows = alcohol + smoking + gambling
    seen = set()
    for code, indicator, year, _, _ in rows:
        key = (code, indicator, year)
        if key in seen:
            raise ValueError(f"Duplicate observation: {code}, {indicator}, {year}")
        seen.add(key)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["iso3", "indicator", "year", "value", "unit"])
        writer.writerows(sorted(rows))

    print(f"Wrote {len(rows):,} rows to {OUTPUT.relative_to(PROJECT_DIR)}")


if __name__ == "__main__":
    main()
