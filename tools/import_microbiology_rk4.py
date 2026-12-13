"""Import the five reviewed RK-4 Markdown packets into the site data format."""

import argparse
import hashlib
import json
import re
from pathlib import Path


PACKETS = ("01-04", "05-08", "09-13", "14-17", "18-20")
MODE_NAMES = {"Понять": "understand", "Выучить": "exam", "Повторить": "recall"}
TOPICS = ("Медицинская микология", "ИППП", "Зоонозы", "Диагностика и ИСМП", "Биобезопасность и сибирская язва")
QUESTION = re.compile(r"Вопрос № (\d+)\. (.+)")
URL = re.compile(r"https://\S+")


def sections(markdown, level):
    parts = re.split(r"^" + "#" * level + r" (.+)\n", markdown, flags=re.MULTILINE)
    titles = parts[1::2]
    if len(titles) != len(set(titles)):
        raise ValueError(f"Duplicate level {level} heading")
    return dict(zip(titles, parts[2::2], strict=True))


def trim_section(markdown):
    return re.sub(r"\n\n---\s*$", "", markdown.rstrip()).strip()


def bibliography(preamble):
    entries = []
    for match in re.finditer(r"^(?:- )?(?:\*\*)?\[([ДК]\d+)\](?:\*\*)? (.+)$", preamble, re.MULTILINE):
        code, label = match.groups()
        url = URL.search(label)
        entries.append({
            "code": code,
            "label": label[:url.start()].rstrip(": ").strip() if url else label,
            **({"url": url.group()} if url else {}),
        })
    return entries


def comparison(markdown, text_header):
    for group in markdown.split("\n\n"):
        if group.startswith(text_header + " |"):
            return group
    raise ValueError(f"Missing comparison table: {text_header}")


def import_packets(source_dir):
    questions = []
    publications = {}
    source_groups = {}
    for packet, topic in zip(PACKETS, TOPICS, strict=True):
        files = list(source_dir.glob(f"Microbiology_RK4_Questions_{packet}*.md"))
        if len(files) != 1:
            raise ValueError(f"{packet}: expected exactly one source file")
        raw = files[0].read_bytes()
        markdown = raw.decode("utf-8-sig").replace("\r\n", "\n")
        source_groups[packet] = {
            "sha256": hashlib.sha256(raw).hexdigest(),
            "references": bibliography(markdown.split("## Вопрос № ", 1)[0]),
        }
        first, last = map(int, packet.split("-"))
        found = []
        for heading, body in sections(markdown, 2).items():
            match = QUESTION.fullmatch(heading)
            if not match:
                publications[heading] = trim_section(body)
                continue
            number = int(match[1])
            found.append(number)
            modes = {MODE_NAMES[key]: trim_section(value) for key, value in sections(body, 3).items()}
            if set(modes) != set(MODE_NAMES.values()) or not all(modes.values()):
                raise ValueError(f"Question {number}: missing or empty mode")
            questions.append({
                "id": f"microbiology-s05-rk04-q{number:03d}", "discipline_id": "microbiology",
                "course": 3, "semester": 5, "assessment": 4, "number": number, "topic": topic,
                "official_question": match[2], "status": "needs_review",
                "medical_verification_status": "partial", "source_group": packet,
                "markdown_modes": modes,
            })
        if found != list(range(first, last + 1)):
            raise ValueError(f"Wrong question order or duplicate in {packet}: {found}")

    def table(number, mode, header):
        return comparison(questions[number - 1]["markdown_modes"][mode], header)

    supplements = [
        ("Медицинская микология", "\n\n".join([
            "#### Классификация микозов", table(1, "exam", "| Группа | Заболевания | Возбудители"),
            "#### Дерматомикозы", table(2, "recall", "| Признак | Трихофития | Микроспория | Эпидермофития"),
            "#### Кандидоз", table(3, "recall", "| Признак | Ответ"),
            "#### Пневмоцистная пневмония", table(4, "recall", "| Признак | Ответ"),
        ])),
        ("Возбудители ИППП", publications["Сравнительная таблица возбудителей ИППП"]),
        ("Зоонозные инфекции", publications["Итоговая сравнительная таблица всех зоонозных инфекций"]),
        ("Вакцины", publications["Все пять вакцин РК-4 — учебная сводка"]),
        ("ПЦР и NASBA", table(14, "exam", "| Признак | ПЦР | NASBA")),
        ("Возбудители госпитальных инфекций", "\n\n".join([
            "#### Возбудители по профилю стационара", table(16, "recall", "| Отделение | Характерные возбудители"),
            "#### Госпитальные штаммы и мониторинг", publications["Сравнение ключевых понятий блока"],
        ])),
    ]
    return {
        "schema_version": 1, "source_groups": source_groups, "questions": questions,
        "supplements": [{"title": title, "markdown": body} for title, body in supplements],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_dir", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = Path(__file__).resolve().parents[1] / "data" / "microbiology-rk4.json"
    data = json.dumps(import_packets(args.source_dir), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if output.read_text(encoding="utf-8") != data:
            parser.exit(1, "RK-4 site data differs from source packets\n")
    else:
        output.write_text(data, encoding="utf-8", newline="\n")
    print("RK-4: 20 questions, 60 modes, 6 comparison topics")


if __name__ == "__main__":
    main()
