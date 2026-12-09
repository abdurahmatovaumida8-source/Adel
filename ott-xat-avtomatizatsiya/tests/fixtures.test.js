// Ҳақиқий Excel намуналарини (tools/make_templates.py яратган) текшириш.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { validate } = require('../n8n/validation.js');
const schema = require('../config/shablon_qoidalari.json');

const root = path.join(__dirname, '..');
const read = (f) => JSON.parse(execFileSync('python3', [path.join(root, 'tools/xlsx_to_json.py'), path.join(root, f)], { encoding: 'utf8' }));

test('namuna_togri.xlsx — хатосиз', () => {
  const d = read('tests/fixtures/namuna_togri.xlsx');
  const r = validate(d.rows, schema, { ott_id: 'OTT001', versiya: d.versiya });
  assert.deepEqual(r.xatolar, []);
  assert.equal(r.qatorlar_soni, 3);
});

test('namuna_xato.xlsx — барча киритилган хатолар топилади', () => {
  const d = read('tests/fixtures/namuna_xato.xlsx');
  const r = validate(d.rows, schema, { ott_id: 'OTT001', versiya: d.versiya });
  const got = r.xatolar.map((x) => `${x.qator}:${x.ustun}`).sort();
  assert.deepEqual(got, [
    '2:Масъул телефони', '2:Таълим шакли', '2:Талабалар жами',
    '3:Бошланиш санаси', '3:Ишга жойлашганлар (%)', '3:Йўналиш номи', '3:Йўналиш шифри', '3:Масъул e-mail', '3:ОТТ коди',
    '4:Тугаш санаси', '4:Йўналиш шифри',
  ].sort());
});

test('бўш шаблон — маълумот йўқ деб қайтарилади', () => {
  const d = read('templates/javob_shabloni.xlsx');
  const r = validate(d.rows, schema, { ott_id: 'OTT001', versiya: d.versiya });
  assert.equal(r.yaroqli, false);
});
