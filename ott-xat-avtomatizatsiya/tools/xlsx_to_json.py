"""Excel варағини n8n "Extract From File" node чиқишига ўхшаш JSON қаторларига айлантиради.
Фойдаланиш: python3 tools/xlsx_to_json.py <файл.xlsx>  ->  {"versiya": ..., "rows": [...]}"""
import json, sys
from openpyxl import load_workbook

wb = load_workbook(sys.argv[1], data_only=True)
ws = wb["Маълумот"]
rows = list(ws.iter_rows(values_only=True))
head = [h for h in rows[0]]
out = [{h: ("" if v is None else v) for h, v in zip(head, r)} for r in rows[1:]]
ver = wb["Созлама"]["B1"].value if "Созлама" in wb.sheetnames else None
print(json.dumps({"versiya": ver, "rows": out}, ensure_ascii=False, default=str))
