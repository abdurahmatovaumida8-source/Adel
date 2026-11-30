"""Builds monitoring/platform/index.html from registry.csv and platform/data.json.

Usage: python3 monitoring/platform/build.py
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
MON = HERE.parent

KEYS = ["id", "tur", "raqam", "qabul", "nomi", "organ", "url", "holat", "tahrir",
        "kuch", "soha", "funk", "imp", "masul", "izoh", "tekshir"]


def load_registry():
    with open(MON / "registry.csv", encoding="utf-8") as f:
        rows = list(csv.reader(f, delimiter=";"))
    head, body = rows[0], rows[1:]
    assert len(head) == len(KEYS), head
    out = []
    for r in body:
        d = dict(zip(KEYS, r))
        for k in ("qabul", "tahrir", "kuch", "tekshir"):
            if not (len(d[k]) == 10 and d[k][4] == "-"):
                d[k] = ""
        out.append(d)
    return out


def js(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def main():
    data = json.loads((HERE / "data.json").read_text(encoding="utf-8"))
    html = (HERE / "template.html").read_text(encoding="utf-8")
    for key, val in (("__REGISTRY__", load_registry()), ("__ALERTS__", data["alerts"]),
                     ("__DEADLINES__", data["deadlines"]), ("__OPEN__", data["open"])):
        assert key in html, key
        html = html.replace(key, js(val))
    (HERE / "index.html").write_text(html, encoding="utf-8")
    print("built", HERE / "index.html")


if __name__ == "__main__":
    main()
