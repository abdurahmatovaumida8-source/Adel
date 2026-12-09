const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { validate, xatolarMatni } = require('../n8n/validation.js');
const schema = require(path.join(__dirname, '../config/shablon_qoidalari.json'));

const togriQator = (o = {}) => ({
  '№': 1,
  'ОТТ коди': 'OTT001',
  'Йўналиш шифри': '60610100',
  'Йўналиш номи': 'Сунъий интеллект',
  'Таълим шакли': 'Кундузги',
  'Ҳудуд': 'Тошкент ш.',
  'Талабалар жами': 120,
  'шундан грант': 40,
  'шундан контракт': 80,
  'Ишга жойлашганлар (%)': 87.5,
  'Бошланиш санаси': '01.09.2026',
  'Тугаш санаси': '30.06.2027',
  'Масъул СТИР': '301234567',
  'Масъул телефони': '+998901234567',
  'Масъул e-mail': 'masul@ott.uz',
  ...o,
});
const ctx = { ott_id: 'OTT001', versiya: '1.0' };

test('тўғри файл — хато йўқ', () => {
  const r = validate([togriQator(), togriQator({ '№': 2, 'Йўналиш шифри': '60710200' })], schema, ctx);
  assert.deepEqual(r.xatolar, []);
  assert.equal(r.yaroqli, true);
  assert.equal(r.qatorlar_soni, 2);
});

test('Excel сериал сана ва матнли сон қабул қилинади', () => {
  const r = validate([togriQator({ 'Бошланиш санаси': 46266, 'Талабалар жами': '120' })], schema, ctx);
  assert.equal(r.yaroqli, true, JSON.stringify(r.xatolar));
});

test('бўш файл', () => {
  const r = validate([], schema, ctx);
  assert.equal(r.yaroqli, false);
  assert.match(r.xatolar[0].xabar, /маълумот қатори йўқ/);
});

test('шаблон версияси эски', () => {
  const r = validate([togriQator()], schema, { ...ctx, versiya: '0.9' });
  assert.ok(r.xatolar.some((x) => /версияси мос эмас/.test(x.xabar)));
});

test('устун ўчирилган ёки номи ўзгартирилган', () => {
  const q = togriQator();
  delete q['Ҳудуд'];
  q['Худуд'] = 'Навоий';
  const r = validate([q], schema, ctx);
  assert.ok(r.xatolar.some((x) => /йўқ ёки номи ўзгартирилган устунлар: Ҳудуд/.test(x.xabar)));
  assert.ok(r.xatolar.some((x) => /ортиқча устунлар: Худуд/.test(x.xabar)));
});

test('ячейка хатолари: мажбурий, формат, рўйхат, ОТТ коди, диапазон', () => {
  const r = validate([togriQator({
    'Йўналиш номи': '',
    'Таълим шакли': 'кундузи',
    'ОТТ коди': 'OTT002',
    'Масъул телефони': '901234567',
    'Масъул e-mail': 'masul@',
    'Ишга жойлашганлар (%)': 120,
    'Бошланиш санаси': '2026-09-01',
    'Йўналиш шифри': '6061',
  })], schema, ctx);
  const ustunlar = r.xatolar.map((x) => x.ustun).sort();
  assert.deepEqual(ustunlar, [
    'Бошланиш санаси', 'Ишга жойлашганлар (%)', 'Йўналиш номи', 'Йўналиш шифри',
    'Масъул e-mail', 'Масъул телефони', 'ОТТ коди', 'Таълим шакли',
  ].sort());
  assert.ok(r.xatolar.every((x) => x.qator === 2));
});

test('мантиқий қоидалар: йиғинди ва сана тартиби', () => {
  const r = validate([togriQator({ 'шундан грант': 50, 'Тугаш санаси': '01.08.2026' })], schema, ctx);
  assert.ok(r.xatolar.some((x) => x.ustun === 'Талабалар жами' && /йиғиндисига \(130\) тенг эмас/.test(x.xabar)));
  assert.ok(r.xatolar.some((x) => x.ustun === 'Тугаш санаси' && /кейин бўлиши керак/.test(x.xabar)));
});

test('мавжуд бўлмаган сана (31.02) рад этилади', () => {
  const r = validate([togriQator({ 'Тугаш санаси': '31.02.2027' })], schema, ctx);
  assert.ok(r.xatolar.some((x) => x.ustun === 'Тугаш санаси'));
});

test('такрорланган калит ва бўш қаторлар', () => {
  const bush = Object.fromEntries(Object.keys(togriQator()).map((k) => [k, '']));
  const r = validate([togriQator(), bush, togriQator({ '№': 3 })], schema, ctx);
  assert.equal(r.qatorlar_soni, 2);
  assert.equal(r.xatolar.length, 1);
  assert.equal(r.xatolar[0].qator, 4);
  assert.match(r.xatolar[0].xabar, /такрорланган қиймат "60610100" \(2-қатор/);
});

test('хатолар матни ОТТ учун', () => {
  const r = validate([togriQator({ 'Таълим шакли': 'X' })], schema, ctx);
  const m = xatolarMatni(r, { xat_raqami: '01-15/245', urinish: 1, maks_urinish: 3 });
  assert.match(m, /1 та хато аниқланди/);
  assert.match(m, /2-қатор, «Таълим шакли» устуни/);
  assert.match(m, /Уриниш: 1\/3/);
  assert.match(xatolarMatni({ yaroqli: true, xatolar: [] }, { xat_raqami: '7' }), /текширувдан ўтди/);
});
