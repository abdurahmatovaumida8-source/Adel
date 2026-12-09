/**
 * ОТТ жавоб файлини (Excel шаблон) автоматик текшириш қоидалари.
 *
 * Тоза функция: n8n Code node ичида ҳам, Node.js тестларида ҳам ишлайди.
 *   validate(rows, schema, ctx) -> { xatolar: [...], yaroqli: bool, qatorlar_soni }
 *
 * rows   — Excel варағидан олинган қаторлар: [{ "Устун номи": қиймат, ... }]
 *          (n8n "Extract From File" / "Spreadsheet File" node чиқиши шу кўринишда)
 * schema — config/shablon_qoidalari.json
 * ctx    — { ott_id: "OTT001", versiya: "1.0" (файлдаги шаблон версияси, ихтиёрий) }
 *
 * Ҳар бир хато: { qator: <Excel қатор рақами | null>, ustun: <номи | null>, xabar: <матн> }
 * Excel қатор рақами = массив индекси + 2 (1-қатор — сарлавҳа).
 */

const bosh = (v) => v === undefined || v === null || String(v).trim() === '';

function sananiOqi(v) {
  // Excel сериал сана (сон) ёки ДД.ММ.ЙЙЙЙ матн ёки Date объект
  if (v instanceof Date && !isNaN(v)) return v;
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    return new Date(Math.round((v - 25569) * 86400 * 1000));
  }
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(v).trim());
  if (!m) return null;
  const [, d, mo, y] = m.map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function sonniOqi(v) {
  if (typeof v === 'number') return v;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}

function ustunniTekshir(qiymat, u, ctx) {
  // Битта ячейка. Хато матнини ёки null қайтаради.
  if (bosh(qiymat)) return u.majburiy ? 'мажбурий майдон тўлдирилмаган' : null;
  const s = String(qiymat).trim();

  switch (u.turi) {
    case 'butun':
    case 'son': {
      const n = sonniOqi(qiymat);
      if (isNaN(n)) return `сон бўлиши керак ("${s}")`;
      if (u.turi === 'butun' && !Number.isInteger(n)) return `бутун сон бўлиши керак ("${s}")`;
      if (u.min !== undefined && n < u.min) return `${u.min} дан кичик бўлмаслиги керак (${n})`;
      if (u.max !== undefined && n > u.max) return `${u.max} дан катта бўлмаслиги керак (${n})`;
      return null;
    }
    case 'sana':
      return sananiOqi(qiymat) ? null : `сана ДД.ММ.ЙЙЙЙ форматида бўлиши керак ("${s}")`;
    case 'telefon':
      return /^\+998\d{9}$/.test(s.replace(/[\s\-()]/g, '')) ? null : `телефон +998XXXXXXXXX форматида бўлиши керак ("${s}")`;
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? null : `e-mail нотўғри ("${s}")`;
    case 'royxat':
      return u.qiymatlar.includes(s) ? null : `рухсат этилган қийматлардан бири бўлиши керак: ${u.qiymatlar.join(', ')} ("${s}")`;
    case 'ott_kodi':
      if (ctx && ctx.ott_id && s !== ctx.ott_id) return `ОТТ коди юборувчи ОТТ (${ctx.ott_id}) билан мос эмас ("${s}")`;
      return null;
    case 'matn':
    default:
      if (u.min_uzunlik && s.length < u.min_uzunlik) return `камида ${u.min_uzunlik} белгидан иборат бўлиши керак`;
      if (u.andoza && !new RegExp(u.andoza).test(s)) return `формат нотўғри: ${u.andoza_izoh || u.andoza} ("${s}")`;
      return null;
  }
}

function validate(rows, schema, ctx = {}) {
  const xatolar = [];
  const add = (qator, ustun, xabar) => xatolar.push({ qator, ustun, xabar });

  // 1. Шаблон версияси
  if (ctx.versiya !== undefined && String(ctx.versiya) !== String(schema.versiya)) {
    add(null, null, `шаблон версияси мос эмас: файлда "${ctx.versiya}", талаб этилади "${schema.versiya}". Янги шаблонни юклаб олинг.`);
  }

  // 2. Бўш файл
  const qatorlar = (rows || []).filter((r) => Object.values(r).some((v) => !bosh(v)));
  if (qatorlar.length === 0) {
    add(null, null, 'файлда маълумот қатори йўқ');
    return { xatolar, yaroqli: false, qatorlar_soni: 0 };
  }

  // 3. Тузилма: устунлар номи
  const kutilgan = schema.ustunlar.map((u) => u.nomi);
  const mavjud = Object.keys(rows[0]);
  const yetishmaydi = kutilgan.filter((n) => !mavjud.includes(n));
  const ortiqcha = mavjud.filter((n) => !kutilgan.includes(n));
  if (yetishmaydi.length) add(null, null, `шаблонда йўқ ёки номи ўзгартирилган устунлар: ${yetishmaydi.join(', ')}`);
  if (ortiqcha.length) add(null, null, `шаблонга қўшилган ортиқча устунлар: ${ortiqcha.join(', ')}`);
  if (yetishmaydi.length) return { xatolar, yaroqli: false, qatorlar_soni: qatorlar.length };

  // 4–5. Ячейкалар (мажбурийлик, формат, рўйхат, ОТТ коди)
  rows.forEach((r, i) => {
    if (!Object.values(r).some((v) => !bosh(v))) return; // бўш қатор — ўтказиб юборилади
    const q = i + 2;
    for (const u of schema.ustunlar) {
      const x = ustunniTekshir(r[u.nomi], u, ctx);
      if (x) add(q, u.nomi, x);
    }
    // 6. Мантиқий қоидалар
    for (const m of schema.mantiqiy_qoidalar || []) {
      if (m.turi === 'yigindi') {
        const jami = sonniOqi(r[m.jami]);
        const qism = m.qismlar.map((k) => sonniOqi(r[k]));
        if (!isNaN(jami) && qism.every((n) => !isNaN(n))) {
          const yig = qism.reduce((a, b) => a + b, 0);
          if (yig !== jami) add(q, m.jami, `«${m.jami}» (${jami}) ${m.qismlar.map((k) => `«${k}»`).join(' + ')} йиғиндисига (${yig}) тенг эмас`);
        }
      }
      if (m.turi === 'sana_tartibi') {
        const a = sananiOqi(r[m.boshi]);
        const b = sananiOqi(r[m.oxiri]);
        if (a && b && a >= b) add(q, m.oxiri, `«${m.oxiri}» «${m.boshi}»дан кейин бўлиши керак`);
      }
    }
  });

  // 7. Такрорлар
  if (schema.kalit_ustun) {
    const korilgan = new Map();
    rows.forEach((r, i) => {
      const k = r[schema.kalit_ustun];
      if (bosh(k)) return;
      const key = String(k).trim();
      if (korilgan.has(key)) add(i + 2, schema.kalit_ustun, `такрорланган қиймат "${key}" (${korilgan.get(key)}-қатор билан бир хил)`);
      else korilgan.set(key, i + 2);
    });
  }

  return { xatolar, yaroqli: xatolar.length === 0, qatorlar_soni: qatorlar.length };
}

/** ОТТга юбориладиган хатолар рўйхати матни (Telegram/e-mail учун). */
function xatolarMatni(natija, { xat_raqami, urinish, maks_urinish, limit = 30 } = {}) {
  if (natija.yaroqli) return `✅ №${xat_raqami} хат бўйича маълумотингиз текширувдан ўтди ва қабул қилинди. Раҳмат!`;
  const qatorlar = natija.xatolar.slice(0, limit).map((x, i) => {
    const joy = [x.qator ? `${x.qator}-қатор` : null, x.ustun ? `«${x.ustun}» устуни` : null].filter(Boolean).join(', ');
    return `${i + 1}) ${joy ? joy + ' — ' : ''}${x.xabar}`;
  });
  const qolgan = natija.xatolar.length - qatorlar.length;
  return [
    `❗ №${xat_raqami} хат бўйича юборилган файлда ${natija.xatolar.length} та хато аниқланди:`,
    ...qatorlar,
    qolgan > 0 ? `... ва яна ${qolgan} та хато (тўлиқ рўйхат иловадаги файлда).` : null,
    '',
    `Илтимос, хатоларни тузатиб, файлни қайта юборинг. Уриниш: ${urinish}/${maks_urinish}.`,
  ].filter((l) => l !== null).join('\n');
}

if (typeof module !== 'undefined') module.exports = { validate, xatolarMatni, sananiOqi, sonniOqi };
