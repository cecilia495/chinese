"""Generate the read-only teacher catalog from the reviewed extraction CSV files."""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path


def rows(folder, name):
    with (folder / name).open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def generate(folder, out):
    vocabulary = rows(folder, "hsk-vocabulary.csv")
    reviews = defaultdict(list)
    for entry in rows(folder, "hsk-review.csv"):
        reviews[entry["word_id"]].append(entry["reason"])
    if [int(entry["official_serial_number"]) for entry in vocabulary] != list(range(1, 1001)):
        raise ValueError("Expected unique official entries 1–1000 in order")
    if Counter(entry["primary_level"] for entry in vocabulary) != {"1": 300, "2": 200, "3": 500}:
        raise ValueError("Unexpected HSK level counts")
    if set(reviews) - {entry["word_id"] for entry in vocabulary}:
        raise ValueError("A review flag references an unknown word")
    catalog = [{
        "serial": int(entry["official_serial_number"]),
        "word": entry["word"],
        "pinyin": entry["pinyin"],
        "level": entry["primary_level"],
        "levelLabel": entry["original_level_label"],
        "partOfSpeech": entry["part_of_speech"],
        "printedPage": int(entry["source_page"]),
        "pdfPage": int(entry["pdf_page"]),
        "reviewFlags": reviews[entry["word_id"]],
    } for entry in vocabulary]
    lines = [json.dumps(entry, ensure_ascii=False, separators=(", ", ": ")) for entry in catalog]
    out.write_text("[\n  " + ",\n  ".join(lines) + "\n]\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_directory", type=Path)
    arguments = parser.parse_args()
    generate(arguments.source_directory, Path(__file__).resolve().parents[1] / "src/lib/curriculum/hsk-catalog.json")
