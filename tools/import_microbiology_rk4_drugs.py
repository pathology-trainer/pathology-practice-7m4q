"""Import the two RK-4 drug packets into the existing card renderer's format."""

import argparse
import hashlib
import json
import re
from pathlib import Path

from import_microbiology_rk4 import MODE_NAMES, sections


PACKETS = {
    "prevention": ("Prevention_01-05", 5, ("Сводная таблица — повторение",)),
    "treatment": ("Treatment_01-07", 7, ("Сравнительная таблица", "Опорные правила")),
}


def import_section(source, section, count, summary_titles):
    raw = source.read_bytes()
    text = raw.decode("utf-8-sig").replace("\r\n", "\n")
    cards = []
    summaries = {}
    for heading, body in sections(text, 2).items():
        if heading in summary_titles:
            summaries[heading] = body.strip()
            continue
        match = re.fullmatch(r"(\d+)\. (.+)", heading)
        if not match:
            raise ValueError(f"Unexpected section in {source.name}: {heading}")
        number, name = int(match[1]), match[2]
        body, marker, note = re.split(r"^(\*\*Источники?:\*\*) ", body, maxsplit=1, flags=re.MULTILINE)
        modes = {MODE_NAMES[label]: value.strip() for label, value in sections(body, 3).items()}
        if list(modes) != list(MODE_NAMES.values()) or not all(modes.values()) or not note.strip():
            raise ValueError(f"Incomplete card: {name}")
        cards.append({
            "id": f"microbiology-s05-rk04-{section}-{number:02d}",
            "number": number,
            "official_question": name,
            "markdown_modes": modes,
            "source_note": f"{marker} {note.strip()}",
        })
    if [card["number"] for card in cards] != list(range(1, count + 1)):
        raise ValueError(f"Wrong card count or order in {source.name}")
    if len({card["official_question"] for card in cards}) != count or tuple(summaries) != summary_titles:
        raise ValueError(f"Duplicate name or missing summary in {source.name}")
    return {
        "source_sha256": hashlib.sha256(raw).hexdigest(),
        "status": "needs_review",
        "cards": cards,
        "supplements": [{"title": title, "markdown": text} for title, text in summaries.items()],
    }


def fingerprint(text):
    data = text.encode("utf-16-le")
    value = 2166136261
    for offset in range(0, len(data), 2):
        value = ((value ^ int.from_bytes(data[offset:offset + 2], "little")) * 16777619) & 0xFFFFFFFF
    return f"{value:x}"


def plain(markdown):
    lines = []
    for line in markdown.splitlines():
        if re.fullmatch(r"\|(?:\s*:?-+:?\s*\|)+", line):
            continue
        lines.append(re.sub(r"^(?:- |\d+\. )", "", line).replace("|", " "))
    text = re.sub(r"\[([^\]]+)\]\(https://[^\s)]+\)", r"\1", " ".join(lines))
    return " ".join(text.replace("**", "").split())


def audit_browser(data, fingerprints):
    rows = []
    for section, entry in data.items():
        for card in entry["cards"]:
            note = card["source_note"]
            urls = "\n".join(re.findall(r"\]\((https://[^\s)]+)\)", note))
            for mode, markdown in card["markdown_modes"].items():
                text = plain(markdown)
                tables = len(re.findall(r"^\|(?:\s*:?-+:?\s*\|)+$", markdown, re.MULTILINE))
                rows.append(",".join(map(str, (section, card["number"], card["official_question"],
                                               mode, fingerprint(text), len(text), tables,
                                               fingerprint(plain(note)), fingerprint(urls)))))
        for supplement in entry["supplements"]:
            print(section, supplement["title"], fingerprint(plain(supplement["markdown"])))
    expected = fingerprint("\n".join(rows))
    if any(actual != expected for actual in fingerprints):
        raise ValueError(f"Browser fingerprint differs from the source: expected {expected}")
    print(f"Browser fingerprint {expected}: {len(rows)} modes, {len(fingerprints)} matching runs")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--browser-fingerprint", nargs="+")
    args = parser.parse_args()
    data = {}
    for section, (packet, count, summary_titles) in PACKETS.items():
        files = list(args.source_dir.glob(f"Microbiology_RK4_{packet}*.md"))
        if len(files) != 1:
            parser.error(f"{section}: expected one packet, found {len(files)}")
        data[section] = import_section(files[0], section, count, summary_titles)
    output = Path(__file__).resolve().parents[1] / "data" / "microbiology-rk4-drugs.json"
    payload = json.dumps({"schema_version": 1, "sections": data}, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if output.read_text(encoding="utf-8") != payload:
            parser.exit(1, "RK-4 drug data differs from source packets\n")
    else:
        output.write_text(payload, encoding="utf-8", newline="\n")
    if args.browser_fingerprint:
        audit_browser(data, args.browser_fingerprint)
    print("RK-4 drugs: 5 prevention cards, 7 treatment cards, 36 modes")


if __name__ == "__main__":
    main()
