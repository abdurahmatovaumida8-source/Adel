// n8n workflow JSON ларининг тузилмасини ва WF5 текшириш кодини синаш.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '../n8n');
const files = fs.readdirSync(dir).filter((f) => /^WF\d.*\.json$/.test(f));

test('7 та workflow мавжуд', () => assert.equal(files.length, 7));

for (const f of files) {
  test(`${f}: тузилма тўғри`, () => {
    const wf = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const names = wf.nodes.map((n) => n.name);
    assert.equal(new Set(names).size, names.length, 'node номлари такрорланмаслиги керак');
    for (const [from, c] of Object.entries(wf.connections)) {
      assert.ok(names.includes(from), `уланиш манбаси йўқ: ${from}`);
      for (const out of c.main) for (const e of out) assert.ok(names.includes(e.node), `уланиш нишони йўқ: ${e.node}`);
    }
    // Ҳар бир node (изоҳ ва триггерлардан ташқари) бирор жойдан кириш олади
    const targets = new Set(Object.values(wf.connections).flatMap((c) => c.main.flat().map((e) => e.node)));
    for (const n of wf.nodes) {
      if (/stickyNote|Trigger|trigger|webhook|emailReadImap/.test(n.type)) continue;
      assert.ok(targets.has(n.name), `«${n.name}» га ҳеч нарса уланмаган`);
    }
    // Code node лари синтаксиси
    for (const n of wf.nodes.filter((n) => n.type === 'n8n-nodes-base.code')) {
      assert.doesNotThrow(() => new Function('$', '$input', '$json', '$env', '$now', `return (async () => {${n.parameters.jsCode}\n})`), `«${n.name}» кодида синтаксис хатоси`);
    }
  });
}

test('WF5 Code node (жойланган validation.js) ишлайди', async () => {
  const wf = JSON.parse(fs.readFileSync(path.join(dir, 'WF5_tekshirish.json'), 'utf8'));
  const node = wf.nodes.find((n) => n.name === 'Қоидалар бўйича текшириш');
  const meta = { ott_id: 'OTT001', xat_id: '01-15/245', urinish: 3, kalit: '01-15/245|OTT001' };
  const rows = [{ '№': 1, 'ОТТ коди': 'OTT001', 'Йўналиш шифри': '60610100', 'Йўналиш номи': 'Сунъий интеллект', 'Таълим шакли': 'Кундузги', 'Ҳудуд': 'Навоий',
    'Талабалар жами': 10, 'шундан грант': 3, 'шундан контракт': 6, 'Ишга жойлашганлар (%)': '', 'Бошланиш санаси': '01.09.2026', 'Тугаш санаси': '30.06.2027',
    'Масъул СТИР': '', 'Масъул телефони': '+998901234567', 'Масъул e-mail': 'a@b.uz' }];
  const $ = (n) => ({
    'WF4 дан': { first: () => ({ json: meta }) },
    'Excel ни ўқиш': { all: () => rows.map((json) => ({ json })) },
    'Шаблон версиясини ўқиш': { all: () => [{ json: { A: 'versiya', B: '1.0' } }] },
  })[n];
  const out = await new Function('$', `return (async () => {${node.parameters.jsCode}\n})()`)($);
  const r = out[0].json;
  assert.equal(r.yaroqli, false);
  assert.equal(r.xatolar_soni, 1);
  assert.equal(r.qolda, true);
  assert.match(r.matn, /йиғиндисига \(9\) тенг эмас/);
  assert.match(r.matn, /қўлда кўриб чиқилади/);
});
