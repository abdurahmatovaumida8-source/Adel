"""ОТТ учун Excel жавоб шаблонини ва синов файлларини яратади.

Ишга тушириш (лойиҳа илдизидан):  python3 tools/make_templates.py
Натижа:
  templates/javob_shabloni.xlsx     — ОТТларга юбориладиган бўш шаблон
  tests/fixtures/namuna_togri.xlsx  — хатосиз намуна (n8n синови учун)
  tests/fixtures/namuna_xato.xlsx   — атайлаб хатолар киритилган намуна
"""
import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
schema = json.loads((ROOT / "config/shablon_qoidalari.json").read_text(encoding="utf-8"))
COLS = [u["nomi"] for u in schema["ustunlar"]]

TOGRI = [
    [1, "OTT001", "60610100", "Сунъий интеллект", "Кундузги", "Тошкент ш.", 120, 40, 80, 87.5, "01.09.2026", "30.06.2027", "301234567", "+998901234567", "masul@ott.uz"],
    [2, "OTT001", "60710200", "Кимёвий технология", "Сиртқи", "Навоий", 60, 15, 45, 72, "01.09.2026", "30.06.2027", "", "+998911112233", "kimyo@ott.uz"],
    [3, "OTT001", "60410100", "Меҳнат муҳофазаси ва техника хавфсизлиги", "Кечки", "Қашқадарё", 45, 10, 35, "", "01.09.2026", "30.06.2027", "", "+998935556677", "mm@ott.uz"],
]
XATO = [
    [1, "OTT001", "60610100", "Сунъий интеллект", "кундузи", "Тошкент ш.", 120, 50, 80, 87.5, "01.09.2026", "30.06.2027", "301234567", "901234567", "masul@ott.uz"],
    [2, "OTT002", "6071", "", "Сиртқи", "Навоий", 60, 15, 45, 120, "2026-09-01", "30.06.2027", "", "+998911112233", "kimyo@"],
    [3, "OTT001", "60610100", "Юриспруденция", "Кечки", "Тошкент ш.", 45, 10, 35, "", "01.09.2026", "01.08.2026", "", "+998935556677", "yur@ott.uz"],
]


def build(path: Path, rows):
    wb = Workbook()
    ws = wb.active
    ws.title = schema["varaq"]
    ws.append(COLS)
    head_fill = PatternFill("solid", fgColor="1F4E78")
    for i, name in enumerate(COLS, start=1):
        c = ws.cell(row=1, column=i)
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = head_fill
        c.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center")
        ws.column_dimensions[get_column_letter(i)].width = max(14, len(name) + 4)
    ws.row_dimensions[1].height = 36
    ws.freeze_panes = "A2"
    for r in rows:
        ws.append(r)
    # Матн сифатида сақланадиган устунлар (олдидаги нол ва рақамлар йўқолмасин)
    for u in schema["ustunlar"]:
        if u["turi"] in ("matn", "telefon", "sana", "ott_kodi"):
            col = get_column_letter(COLS.index(u["nomi"]) + 1)
            for row in range(2, 502):
                ws[f"{col}{row}"].number_format = "@"

    # Маълумотнома (рўйхатлар) ва Excel ичидаги танлов рўйхатлари
    ref = wb.create_sheet("Маълумотнома")
    col_idx = 1
    for u in schema["ustunlar"]:
        if u["turi"] != "royxat":
            continue
        ref.cell(row=1, column=col_idx, value=u["nomi"]).font = Font(bold=True)
        for j, v in enumerate(u["qiymatlar"], start=2):
            ref.cell(row=j, column=col_idx, value=v)
        L = get_column_letter(col_idx)
        dv = DataValidation(type="list", formula1=f"='Маълумотнома'!${L}$2:${L}${len(u['qiymatlar']) + 1}",
                            allow_blank=not u["majburiy"], showErrorMessage=True,
                            errorTitle="Нотўғри қиймат", error="Рўйхатдан танланг")
        target = get_column_letter(COLS.index(u["nomi"]) + 1)
        dv.add(f"{target}2:{target}500")
        ws.add_data_validation(dv)
        ref.column_dimensions[L].width = 24
        col_idx += 1

    # Йўриқнома
    help_ws = wb.create_sheet("Йўриқнома")
    help_ws.column_dimensions["A"].width = 30
    help_ws.column_dimensions["B"].width = 80
    help_ws.append(["Устун", "Талаб"])
    for u in schema["ustunlar"]:
        talab = {"butun": "бутун сон", "son": "сон", "sana": "сана ДД.ММ.ЙЙЙЙ", "telefon": "+998XXXXXXXXX",
                 "email": "e-mail", "royxat": "рўйхатдан танланади", "ott_kodi": "ОТТ коди (реестрдаги)"}.get(u["turi"], u.get("andoza_izoh", "матн"))
        if "min" in u or "max" in u:
            talab += f" [{u.get('min', '')}…{u.get('max', '')}]"
        help_ws.append([u["nomi"], ("МАЖБУРИЙ. " if u["majburiy"] else "") + talab])
    help_ws.append([])
    help_ws.append(["Муҳим", "Устун номлари ва тартибини ўзгартирманг. Файлни ўзгартирмасдан қайта номламанг. Бир қатор — бир йўналиш."])
    for c in help_ws[1]:
        c.font = Font(bold=True)

    # Созлама (шаблон версияси, яширин)
    cfg = wb.create_sheet("Созлама")
    cfg["A1"], cfg["B1"] = "versiya", schema["versiya"]
    cfg.sheet_state = "hidden"
    cfg.protection.sheet = True

    path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)
    print("✓", path.relative_to(ROOT))


build(ROOT / "templates/javob_shabloni.xlsx", [])
build(ROOT / "tests/fixtures/namuna_togri.xlsx", TOGRI)
build(ROOT / "tests/fixtures/namuna_xato.xlsx", XATO)
