/**
 * n8n workflow JSON файлларини яратади (n8n/WF*.json).
 * Ишга тушириш: node tools/build_workflows.js
 *
 * Нега генератор: WF5 даги текшириш коди n8n/validation.js ва config/shablon_qoidalari.json
 * дан автоматик жойланади — қоидалар бир жойда сақланади ва тестлардан ўтган код ишлатилади.
 *
 * Созланадиган ўзгарувчилар (n8n серверидаги environment):
 *   NQAAE_SHEET_ID, NQAAE_DRIVE_FOLDER_ID, NQAAE_ADMIN_CHAT_ID, NQAAE_REPORT_CHAT_ID,
 *   NQAAE_REPORT_EMAIL, NQAAE_BOT_USERNAME, N8N_PUBLIC_URL,
 *   WF2_ID, WF4_ID, WF5_ID, WF6_ID (импортдан кейин workflow ID лари)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'n8n');
const validationSrc = fs.readFileSync(path.join(ROOT, 'n8n/validation.js'), 'utf8')
  .replace(/^if \(typeof module.*$/m, '');
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/shablon_qoidalari.json'), 'utf8'));

const CRED = {
  sheets: { googleSheetsOAuth2Api: { id: 'SET_ME', name: 'NQAAE Google Sheets' } },
  drive: { googleDriveOAuth2Api: { id: 'SET_ME', name: 'NQAAE Google Drive' } },
  gmail: { gmailOAuth2: { id: 'SET_ME', name: 'NQAAE Gmail' } },
  tg: { telegramApi: { id: 'SET_ME', name: 'NQAAE Telegram Bot' } },
  imap: { imap: { id: 'SET_ME', name: 'NQAAE IMAP' } },
};
const SHEET = '={{ $env.NQAAE_SHEET_ID }}';

function wf(name, nodes, edges, note) {
  let x = 0;
  const placed = nodes.map((n, i) => ({
    id: `${name}-${i}`.replace(/\W/g, '').slice(0, 20) + i,
    position: n.position || [(x += 240), 300 + (n.dy || 0)],
    typeVersion: 1,
    ...n,
  }));
  placed.forEach((n) => delete n.dy);
  const connections = {};
  for (const [from, to, outIdx = 0] of edges) {
    connections[from] ??= { main: [] };
    while (connections[from].main.length <= outIdx) connections[from].main.push([]);
    connections[from].main[outIdx].push({ node: to, type: 'main', index: 0 });
  }
  if (note) {
    placed.unshift({
      id: 'note0', name: 'Изоҳ', type: 'n8n-nodes-base.stickyNote', typeVersion: 1,
      position: [0, 0], parameters: { content: note, width: 520, height: 220 },
    });
  }
  return { name, nodes: placed, connections, settings: { executionOrder: 'v1', timezone: 'Asia/Tashkent' }, pinData: {}, active: false };
}

const code = (name, jsCode, extra = {}) => ({ name, type: 'n8n-nodes-base.code', typeVersion: 2, parameters: { jsCode }, ...extra });
const sheetRead = (name, sheet, extra = {}) => ({
  name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, credentials: CRED.sheets,
  parameters: { operation: 'read', documentId: { __rl: true, mode: 'id', value: SHEET }, sheetName: { __rl: true, mode: 'name', value: sheet }, options: {} },
  alwaysOutputData: true, ...extra,
});
const sheetUpsert = (name, sheet, matchCol, extra = {}) => ({
  name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, credentials: CRED.sheets,
  parameters: {
    operation: 'appendOrUpdate', documentId: { __rl: true, mode: 'id', value: SHEET }, sheetName: { __rl: true, mode: 'name', value: sheet },
    columns: { mappingMode: 'autoMapInputData', matchingColumns: [matchCol], value: {} }, options: {},
  }, ...extra,
});
const sheetUpsertCols = (name, sheet, matchCol, value, extra = {}) => {
  const n = sheetUpsert(name, sheet, matchCol, extra);
  n.parameters.columns = { mappingMode: 'defineBelow', matchingColumns: [matchCol], value };
  return n;
};
const sheetAppend = (name, sheet, extra = {}) => ({
  name, type: 'n8n-nodes-base.googleSheets', typeVersion: 4.5, credentials: CRED.sheets,
  parameters: {
    operation: 'append', documentId: { __rl: true, mode: 'id', value: SHEET }, sheetName: { __rl: true, mode: 'name', value: sheet },
    columns: { mappingMode: 'autoMapInputData', value: {} }, options: {},
  }, ...extra,
});
const tgSend = (name, chatId, text, extra = {}, params = {}) => ({
  name, type: 'n8n-nodes-base.telegram', typeVersion: 1.2, credentials: CRED.tg, onError: 'continueRegularOutput',
  parameters: { chatId, text, additionalFields: { parse_mode: 'HTML', appendAttribution: false }, ...params }, ...extra,
});
const gmailSend = (name, sendTo, subject, message, extra = {}) => ({
  name, type: 'n8n-nodes-base.gmail', typeVersion: 2.1, credentials: CRED.gmail, onError: 'continueRegularOutput',
  parameters: { sendTo, subject, emailType: 'html', message, options: { appendAttribution: false } }, ...extra,
});
const execWf = (name, envId, extra = {}) => ({
  name, type: 'n8n-nodes-base.executeWorkflow', typeVersion: 1.2,
  parameters: { workflowId: { __rl: true, mode: 'id', value: `={{ $env.${envId} }}` }, options: { waitForSubWorkflow: false } }, ...extra,
});
const execTrigger = (name = 'Бошқа WF дан чақирилганда') => ({
  name, type: 'n8n-nodes-base.executeWorkflowTrigger', typeVersion: 1.1, parameters: { inputSource: 'passthrough' },
});
const schedule = (name, cron) => ({
  name, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2,
  parameters: { rule: { interval: [{ field: 'cronExpression', expression: cron }] } },
});

const workflows = {};

/* ---------------- WF0: Telegram бот — ягона кириш нуқтаси ---------------- */
workflows.WF0_telegram_bot = wf('WF0 Telegram бот (кириш нуқтаси ва рўйхатдан ўтиш)', [
  { name: 'Telegram Trigger', type: 'n8n-nodes-base.telegramTrigger', typeVersion: 1.1, credentials: CRED.tg, webhookId: 'nqaae-bot',
    parameters: { updates: ['message', 'callback_query'], additionalFields: {} } },
  code('Хабар турини аниқлаш', `
const u = $json;
const cb = u.callback_query;
const m = u.message || {};
const chat_id = String(cb ? cb.message.chat.id : m.chat?.id);
const user = cb ? cb.from : m.from;
let tur = 'yordam', data = {};
if (cb) {
  const [amal, token] = String(cb.data || '').split(':');
  tur = amal === 'ack' ? 'qabul' : amal === 'ijro' ? 'ijro' : amal === 'xat' ? 'javob_tanlov' : 'yordam';
  data = { token, callback_id: cb.id };
} else if (m.text && m.text.startsWith('/start ')) {
  tur = 'royxat_token'; data = { reg_token: m.text.slice(7).trim() };
} else if (m.contact) {
  tur = 'royxat_tel'; data = { telefon: '+' + String(m.contact.phone_number).replace(/\\D/g, '') };
} else if (m.document) {
  tur = 'fayl'; data = { file_id: m.document.file_id, file_name: m.document.file_name, caption: m.caption || '' };
} else if (m.text && /^\\/(holat|qarzdorlar|eslatma)/.test(m.text)) {
  tur = 'buyruq'; data = { buyruq: m.text.trim() };
}
return [{ json: { tur, chat_id, username: user?.username || '', ism: [user?.first_name, user?.last_name].filter(Boolean).join(' '), ...data } }];`),
  { name: 'Йўналтириш', type: 'n8n-nodes-base.switch', typeVersion: 3.2, parameters: {
    rules: { values: ['royxat_token', 'royxat_tel', 'qabul', 'ijro', 'fayl', 'javob_tanlov', 'buyruq'].map((t) => ({
      conditions: { options: { caseSensitive: true, typeValidation: 'strict' }, combinator: 'and',
        conditions: [{ leftValue: '={{ $json.tur }}', rightValue: t, operator: { type: 'string', operation: 'equals' } }] },
      renameOutput: true, outputKey: t })) },
    options: { fallbackOutput: 'extra' } } },
  // рўйхатдан ўтиш: 1-қадам token
  sheetRead('ОТТ реестри (token)', 'ОТТ_реестр', { dy: -360 }),
  code('Token текшириш', `
const s = $('Йўналтириш').first().json;
const ott = $input.all().map(i => i.json).find(r => String(r.reg_token) === s.reg_token);
if (!ott) return [{ json: { chat_id: s.chat_id, matn: '⛔ Ҳавола яроқсиз ёки муддати ўтган. NQAAE масъулига мурожаат қилинг.', topildi: false } }];
return [{ json: { chat_id: s.chat_id, ott_id: ott.ott_id, matn: \`Ассалому алайкум! Сиз <b>\${ott.ott_nomi}</b> масъули сифатида рўйхатдан ўтмоқдасиз. Тасдиқлаш учун пастдаги тугма орқали телефон рақамингизни юборинг.\`, topildi: true } }];`, { dy: -360 }),
  { name: 'Token топилдими?', type: 'n8n-nodes-base.if', typeVersion: 2.2, dy: -360, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json.topildi }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  sheetUpsertCols('chat_id ни вақтинча сақлаш', 'ОТТ_реестр', 'ott_id', { ott_id: '={{ $json.ott_id }}', kutilayotgan_chat_id: '={{ $json.chat_id }}' }, { dy: -360 }),
  tgSend('Token хатоси', '={{ $json.chat_id }}', '={{ $json.matn }}', { dy: -480 }),
  tgSend('Телефон сўраш', '={{ $("Token текшириш").first().json.chat_id }}', '={{ $("Token текшириш").first().json.matn }}', { dy: -360 },
    { replyMarkup: 'replyKeyboard', replyKeyboard: { rows: [{ row: { buttons: [{ text: '📱 Рақамни юбориш', additionalFields: { request_contact: true } }] } }] }, replyKeyboardOptions: { one_time_keyboard: true, resize_keyboard: true } }),
  // рўйхатдан ўтиш: 2-қадам телефон
  sheetRead('ОТТ реестри (телефон)', 'ОТТ_реестр', { dy: -180 }),
  code('Телефонни солиштириш', `
const s = $('Йўналтириш').first().json;
const norm = (t) => String(t || '').replace(/\\D/g, '').slice(-9);
const ott = $input.all().map(i => i.json).find(r => String(r.kutilayotgan_chat_id) === s.chat_id);
if (!ott) return [{ json: { chat_id: s.chat_id, ok: false, matn: 'Аввал NQAAE юборган шахсий ҳавола орқали ботни очинг.' } }];
if (norm(ott.telefon) !== norm(s.telefon)) return [{ json: { chat_id: s.chat_id, ok: false, matn: '⛔ Телефон рақами реестрдаги масъул рақами билан мос эмас. NQAAE масъулига мурожаат қилинг.' } }];
return [{ json: { ok: true, chat_id: s.chat_id, ott_id: ott.ott_id, telegram_chat_id: s.chat_id, telegram_username: s.username, royxat_sanasi: new Date().toISOString(),
  matn: \`✅ Сиз <b>\${ott.ott_nomi}</b> масъули сифатида рўйхатдан ўтдингиз. Энди NQAAE хатлари ва хабарномалари шу ерга келади.\` } }];`, { dy: -180 }),
  { name: 'Мос келдими?', type: 'n8n-nodes-base.if', typeVersion: 2.2, dy: -180, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json.ok }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  sheetUpsertCols('chat_id ни реестрга ёзиш', 'ОТТ_реестр', 'ott_id', { ott_id: '={{ $json.ott_id }}', telegram_chat_id: '={{ $json.telegram_chat_id }}', telegram_username: '={{ $json.telegram_username }}', royxat_sanasi: '={{ $json.royxat_sanasi }}', kutilayotgan_chat_id: '' }, { dy: -180 }),
  tgSend('Рўйхат натижаси', '={{ $("Телефонни солиштириш").first().json.chat_id }}', '={{ $("Телефонни солиштириш").first().json.matn }}', { dy: -180 }),
  execWf('→ WF2 қабул', 'WF2_ID', { dy: 0 }),
  execWf('→ WF2 ижрога олиш', 'WF2_ID', { dy: 120 }),
  execWf('→ WF4 файл', 'WF4_ID', { dy: 240 }),
  execWf('→ WF4 хат танлови', 'WF4_ID', { dy: 360 }),
  execWf('→ WF6 буйруқ', 'WF6_ID', { dy: 480 }),
  tgSend('Ёрдам', '={{ $json.chat_id }}', 'ℹ️ Бу NQAAE расмий боти. Хатлар шу ерга келади: «✅ Қабул қилдим» тугмасини босинг, жавобни Excel шаблонда файл сифатида юборинг. Савол бўлса — NQAAE масъулига мурожаат қилинг.', { dy: 600 }),
], [
  ['Telegram Trigger', 'Хабар турини аниқлаш'], ['Хабар турини аниқлаш', 'Йўналтириш'],
  ['Йўналтириш', 'ОТТ реестри (token)', 0], ['ОТТ реестри (token)', 'Token текшириш'],
  ['Token текшириш', 'Token топилдими?'], ['Token топилдими?', 'chat_id ни вақтинча сақлаш', 0], ['Token топилдими?', 'Token хатоси', 1], ['chat_id ни вақтинча сақлаш', 'Телефон сўраш'],
  ['Йўналтириш', 'ОТТ реестри (телефон)', 1], ['ОТТ реестри (телефон)', 'Телефонни солиштириш'], ['Телефонни солиштириш', 'Мос келдими?'],
  ['Мос келдими?', 'chat_id ни реестрга ёзиш', 0], ['chat_id ни реестрга ёзиш', 'Рўйхат натижаси'], ['Мос келдими?', 'Рўйхат натижаси', 1],
  ['Йўналтириш', '→ WF2 қабул', 2], ['Йўналтириш', '→ WF2 ижрога олиш', 3], ['Йўналтириш', '→ WF4 файл', 4],
  ['Йўналтириш', '→ WF4 хат танлови', 5], ['Йўналтириш', '→ WF6 буйруқ', 6], ['Йўналтириш', 'Ёрдам', 7],
], '## WF0 — Telegram бот\nБитта бот фақат битта webhook га эга бўла олади, шунинг учун барча Telegram янгиланишлари шу ерга келади ва бошқа WF ларга тарқатилади.\n\n**Рўйхатдан ўтиш:** `t.me/<bot>?start=<reg_token>` → бот телефон сўрайди → реестрдаги рақам билан солиштирилади → `telegram_chat_id` ёзилади.');

/* ---------------- WF1: Хатни юбориш ---------------- */
workflows.WF1_xat_yuborish = wf('WF1 Хатни ОТТларга юбориш (Telegram + e-mail)', [
  schedule('Ҳар 5 дақиқада', '*/5 8-19 * * 1-6'),
  sheetRead('Хатлар', 'Хатлар'),
  sheetRead('ОТТ реестри', 'ОТТ_реестр', { executeOnce: true }),
  code('Юбориш рўйхатини тузиш', `
const xatlar = $('Хатлар').all().map(i => i.json).filter(x => x.status === 'Юборишга тайёр');
const reestr = $('ОТТ реестри').all().map(i => i.json).filter(o => String(o.faol).toLowerCase() === 'ҳа');
const base = $env.N8N_PUBLIC_URL;
const out = [];
for (const x of xatlar) {
  const kimga = String(x.qabul_qiluvchilar || 'ҳаммаси').trim();
  const royxat = kimga === 'ҳаммаси' ? reestr : reestr.filter(o => kimga.split(/[,;\\s]+/).includes(o.ott_id));
  for (const o of royxat) {
    const token = crypto.randomUUID();
    out.push({ json: {
      xat_id: x.xat_id, raqam: x.raqam, sana: x.sana, mavzu: x.mavzu, mazmun: x.mazmun, muddat: x.muddat,
      pdf_url: x.pdf_url, shablon_url: x.shablon_url,
      ott_id: o.ott_id, ott_nomi: o.ott_nomi, masul_fish: o.masul_fish, telegram_chat_id: o.telegram_chat_id,
      email_rasmiy: o.email_rasmiy, email_masul: o.email_masul, zaxira_kontakt: o.zaxira_kontakt,
      token, ack_url: \`\${base}/webhook/nqaae-ack?t=\${token}\`,
    } });
  }
}
return out;`),
  tgSend('Telegram: хат матни', '={{ $json.telegram_chat_id }}',
    '=📨 <b>NQAAE расмий хати</b>\nҲурматли {{ $json.masul_fish }}!\n<b>{{ $json.ott_nomi }}</b>га №{{ $json.raqam }} ({{ $json.sana }}) «{{ $json.mavzu }}» хат юборилди.\n\n{{ $json.mazmun }}\n\n⏳ Ижро муддати: <b>{{ $json.muddat }}</b>\n📄 Хат: {{ $json.pdf_url }}\n📊 Жавоб шаблони: {{ $json.shablon_url }}\n\nИлтимос, хат қабул қилинганини тасдиқланг.',
    { dy: -120 }, { replyMarkup: 'inlineKeyboard', inlineKeyboard: { rows: [{ row: { buttons: [
      { text: '✅ Қабул қилдим', additionalFields: { callback_data: '=ack:{{ $json.token }}' } },
      { text: '▶️ Ижрога олдим', additionalFields: { callback_data: '=ijro:{{ $json.token }}' } }] } }] } }),
  gmailSend('E-mail: хат', '={{ [$json.email_rasmiy, $json.email_masul].filter(Boolean).join(",") }}',
    '=NQAAE: №{{ $json.raqam }} ({{ $json.sana }}) — {{ $json.mavzu }}',
    '=<p>Ҳурматли {{ $json.masul_fish }}!</p><p><b>{{ $json.ott_nomi }}</b>га №{{ $json.raqam }} ({{ $json.sana }}) «{{ $json.mavzu }}» хат юборилди.</p><p>{{ $json.mazmun }}</p><p>Ижро муддати: <b>{{ $json.muddat }}</b></p><p>Хат: <a href="{{ $json.pdf_url }}">PDF</a> · Жавоб шаблони: <a href="{{ $json.shablon_url }}">Excel</a></p><p style="margin:24px 0"><a href="{{ $json.ack_url }}" style="background:#1F4E78;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">✅ Хатни қабул қилдим</a></p><p>Жавоб файлини ушбу хатга жавоб (reply) тарзида ёки Telegram бот орқали юборинг. Мавзудаги №{{ $json.raqam }} ни ўчирманг.</p>',
    { dy: 120 }),
  { name: 'Натижаларни бирлаштириш', type: 'n8n-nodes-base.merge', typeVersion: 3, parameters: { mode: 'combine', combineBy: 'combineByPosition', options: {} } },
  code('Журнал ва ҳолат қаторлари', `
const items = $('Юбориш рўйхатини тузиш').all();
const tg = $('Telegram: хат матни').all();
const em = $('E-mail: хат').all();
const now = new Date().toISOString();
return items.map((it, i) => {
  const x = it.json;
  const tgOk = !!(tg[i] && !tg[i].json.error && x.telegram_chat_id);
  const emOk = !!(em[i] && !em[i].json.error);
  return { json: {
    kalit: \`\${x.xat_id}|\${x.ott_id}\`, xat_id: x.xat_id, ott_id: x.ott_id, ott_nomi: x.ott_nomi, token: x.token,
    holat: (tgOk || emOk) ? 'Юборилди' : 'Етказилмади',
    yuborilgan_vaqt: now, tg_yetkazildi: tgOk ? 'ҳа' : 'йўқ', email_yetkazildi: emOk ? 'ҳа' : 'йўқ',
    xato_matni: [!tgOk ? ('TG: ' + (tg[i]?.json.error?.message || (x.telegram_chat_id ? 'хато' : 'бот рўйхатдан ўтмаган'))) : null, !emOk ? ('E-mail: ' + (em[i]?.json.error?.message || 'хато')) : null].filter(Boolean).join('; '),
    eslatmalar_soni: 0, urinishlar_soni: 0, muddat: x.muddat, zaxira_kontakt: x.zaxira_kontakt,
  } };
});`),
  sheetUpsert('Ижро_ҳолати га ёзиш', 'Ижро_ҳолати', 'kalit'),
  code('Етказилмаганлар ва хат статуси', `
const rows = $('Журнал ва ҳолат қаторлари').all().map(i => i.json);
const xatlar = [...new Set(rows.map(r => r.xat_id))].map(xat_id => ({ json: { _t: 'xat', xat_id, status: 'Юборилди', yuborilgan_vaqt: new Date().toISOString() } }));
const fail = rows.filter(r => r.holat === 'Етказилмади' || r.xato_matni);
const alert = fail.length ? [{ json: { _t: 'alert', matn: '⚠️ <b>Етказишда муаммо</b>\\n' + fail.map(f => \`• \${f.ott_nomi} (\${f.xat_id}): \${f.xato_matni}. Захира: \${f.zaxira_kontakt || '—'}\`).join('\\n') } }] : [];
return [...xatlar, ...alert];`),
  { name: 'Турига қараб', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json._t }}', rightValue: 'xat', operator: { type: 'string', operation: 'equals' } }] }, options: {} } },
  sheetUpsert('Хатлар статуси', 'Хатлар', 'xat_id', { dy: -120 }),
  tgSend('NQAAE масъулига огоҳлантириш', '={{ $env.NQAAE_ADMIN_CHAT_ID }}', '={{ $json.matn }}', { dy: 120 }),
], [
  ['Ҳар 5 дақиқада', 'Хатлар'], ['Хатлар', 'ОТТ реестри'], ['ОТТ реестри', 'Юбориш рўйхатини тузиш'],
  ['Юбориш рўйхатини тузиш', 'Telegram: хат матни'], ['Юбориш рўйхатини тузиш', 'E-mail: хат'],
  ['Telegram: хат матни', 'Натижаларни бирлаштириш'], ['E-mail: хат', 'Натижаларни бирлаштириш'],
  ['Натижаларни бирлаштириш', 'Журнал ва ҳолат қаторлари'], ['Журнал ва ҳолат қаторлари', 'Ижро_ҳолати га ёзиш'],
  ['Ижро_ҳолати га ёзиш', 'Етказилмаганлар ва хат статуси'], ['Етказилмаганлар ва хат статуси', 'Турига қараб'],
  ['Турига қараб', 'Хатлар статуси', 0], ['Турига қараб', 'NQAAE масъулига огоҳлантириш', 1],
], '## WF1 — Хатни юбориш\n`Хатлар` варағида статус = **Юборишга тайёр** бўлган ҳар бир хат учун танланган ОТТларга Telegram (тугмалар билан) ва e-mail (тасдиқлаш ҳаволаси билан) юборилади. Ҳар ОТТ учун ноёб token. Натижа `Ижро_ҳолати` га ёзилади, етказилмаганлар NQAAE масъулига хабар қилинади.');
// merge node needs second input index 1 for e-mail
workflows.WF1_xat_yuborish.connections['E-mail: хат'].main[0][0].index = 1;

/* ---------------- WF2: Қабулни тасдиқлаш ---------------- */
workflows.WF2_qabul_tasdiqlash = wf('WF2 Қабулни тасдиқлаш ва ижрога олиш', [
  execTrigger('Telegram тугмасидан (WF0)'),
  { name: 'E-mail ҳаволаси (webhook)', type: 'n8n-nodes-base.webhook', typeVersion: 2, webhookId: 'nqaae-ack', dy: 200,
    parameters: { path: 'nqaae-ack', httpMethod: 'GET', responseMode: 'responseNode', options: {} } },
  code('Манбани текислаш', `
return $input.all().map(i => {
  const j = i.json;
  if (j.query) return { json: { manba: 'email', token: j.query.t, amal: 'qabul', kim: 'e-mail ҳавола', ip: j.headers?.['x-forwarded-for'] || '' } };
  return { json: { manba: 'telegram', token: j.token, amal: j.tur, kim: '@' + (j.username || j.ism), chat_id: j.chat_id, callback_id: j.callback_id } };
});`),
  sheetRead('Ижро_ҳолати', 'Ижро_ҳолати', { executeOnce: true }),
  code('Ҳолатни ҳисоблаш', `
const s = $('Манбани текислаш').first().json;
const row = $('Ижро_ҳолати').all().map(i => i.json).find(r => r.token === s.token);
if (!row) return [{ json: { ...s, ok: false, javob: '⛔ Ҳавола яроқсиз ёки хат топилмади.' } }];
const now = new Date().toISOString();
const yakuniy = ['Жавоб келди', 'Текширилмоқда', 'Қайтарилди', 'Қабул қилинди (якунланди)'];
if (yakuniy.includes(row.holat)) return [{ json: { ...s, ok: false, kalit: row.kalit, javob: \`ℹ️ Бу хат бўйича ҳолат: «\${row.holat}».\` } }];
if (s.amal === 'qabul' && row.qabul_vaqti) return [{ json: { ...s, ok: false, kalit: row.kalit, javob: \`ℹ️ Хат аввал (\${row.qabul_vaqti}) қабул қилинган.\` } }];
const upd = { kalit: row.kalit };
if (s.amal === 'qabul' || !row.qabul_vaqti) Object.assign(upd, { holat: 'Қабул қилинди', qabul_vaqti: now, kim_tasdiqladi: s.kim, tasdiq_kanali: s.manba });
if (s.amal === 'ijro') Object.assign(upd, { holat: 'Ижрода', ijro_vaqti: now });
const javob = s.amal === 'ijro'
  ? \`▶️ №\${row.xat_id} хат ижрога олинди. Муддат: \${row.muddat}. Жавобни Excel шаблонда шу ботга юборинг.\`
  : \`✅ №\${row.xat_id} хат \${now.slice(0,16).replace('T',' ')} да қабул қилинди. Ижро муддати: \${row.muddat}.\\nМаълумотни Excel шаблонда шу ботга файл сифатида ёки e-mail жавоби орқали юборинг.\`;
return [{ json: { ...s, ok: true, upd, javob, xat_id: row.xat_id, ott_id: row.ott_id } }];`),
  { name: 'Янгилаш керакми?', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json.ok }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  { ...code('Янгиланадиган қатор', 'return [{ json: $json.upd }];'), dy: -120 },
  sheetUpsert('Ижро_ҳолати ни янгилаш', 'Ижро_ҳолати', 'kalit', { dy: -120 }),
  code('Жавобни тайёрлаш', 'return [{ json: $("Ҳолатни ҳисоблаш").first().json }];'),
  { name: 'Каналга қараб', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json.manba }}', rightValue: 'telegram', operator: { type: 'string', operation: 'equals' } }] }, options: {} } },
  { name: 'Тугма босилганини тасдиқлаш', type: 'n8n-nodes-base.telegram', typeVersion: 1.2, credentials: CRED.tg, onError: 'continueRegularOutput', dy: -120,
    parameters: { resource: 'callback', queryId: '={{ $json.callback_id }}', additionalFields: { text: 'Қабул қилинди' } } },
  tgSend('Telegram: тасдиқ хабарномаси', '={{ $("Жавобни тайёрлаш").first().json.chat_id }}', '={{ $("Жавобни тайёрлаш").first().json.javob }}', { dy: -120 }),
  { name: 'Браузерга жавоб', type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.1, dy: 120,
    parameters: { respondWith: 'text', responseBody: '=<html><head><meta charset="utf-8"><title>NQAAE</title></head><body style="font-family:sans-serif;max-width:560px;margin:60px auto;text-align:center"><h2>{{ $json.javob }}</h2><p>Раҳмат. Ушбу саҳифани ёпишингиз мумкин.</p></body></html>',
      options: { responseHeaders: { entries: [{ name: 'Content-Type', value: 'text/html; charset=utf-8' }] } } } },
], [
  ['Telegram тугмасидан (WF0)', 'Манбани текислаш'], ['E-mail ҳаволаси (webhook)', 'Манбани текислаш'],
  ['Манбани текислаш', 'Ижро_ҳолати'], ['Ижро_ҳолати', 'Ҳолатни ҳисоблаш'], ['Ҳолатни ҳисоблаш', 'Янгилаш керакми?'],
  ['Янгилаш керакми?', 'Янгиланадиган қатор', 0], ['Янгиланадиган қатор', 'Ижро_ҳолати ни янгилаш'], ['Ижро_ҳолати ни янгилаш', 'Жавобни тайёрлаш'],
  ['Янгилаш керакми?', 'Жавобни тайёрлаш', 1], ['Жавобни тайёрлаш', 'Каналга қараб'],
  ['Каналга қараб', 'Тугма босилганини тасдиқлаш', 0], ['Тугма босилганини тасдиқлаш', 'Telegram: тасдиқ хабарномаси'],
  ['Каналга қараб', 'Браузерга жавоб', 1],
], '## WF2 — Қабулни тасдиқлаш\nИкки манба: Telegram тугмаси (WF0 орқали) ва e-mail даги «Хатни қабул қилдим» ҳаволаси (`/webhook/nqaae-ack?t=<token>`). Ҳолат **Қабул қилинди** ёки **Ижрода** га ўтади, вақт ва ким тасдиқлагани ёзилади, ОТТ масъулига тасдиқ хабарномаси юборилади. Такрорий босиш хавфсиз.');

/* ---------------- WF3: Назорат ва эслатмалар ---------------- */
workflows.WF3_nazorat_eslatma = wf('WF3 Назорат ва эслатмалар', [
  schedule('Ҳар куни 09:00 ва 15:00', '0 9,15 * * 1-6'),
  sheetRead('Ижро_ҳолати', 'Ижро_ҳолати'),
  sheetRead('ОТТ реестри', 'ОТТ_реестр', { executeOnce: true }),
  sheetRead('Созламалар', 'Созламалар', { executeOnce: true }),
  code('Қоидаларни қўллаш', `
const cfg = Object.fromEntries($('Созламалар').all().map(i => [i.json.kalit, i.json.qiymat]));
const H1 = Number(cfg.qabul_eslatma_soat || 4), H2 = Number(cfg.qabul_eskalatsiya_soat || 24);
const KUNLAR = String(cfg.muddat_eslatma_kunlar || '3,1,0').split(',').map(Number);
const MAX = Number(cfg.maks_eslatma || 6);
const reestr = Object.fromEntries($('ОТТ реестри').all().map(i => [i.json.ott_id, i.json]));
const parseD = (s) => { const m = /^(\\d{2})\\.(\\d{2})\\.(\\d{4})/.exec(String(s)); return m ? new Date(+m[3], m[2]-1, +m[1], 23, 59) : new Date(s); };
const now = new Date();
const out = [], adm = [];
for (const r of $('Ижро_ҳолати').all().map(i => i.json)) {
  if (['Қабул қилинди (якунланди)', 'Етказилмади'].includes(r.holat)) continue;
  const o = reestr[r.ott_id] || {};
  const soat = (now - new Date(r.yuborilgan_vaqt)) / 36e5;
  const qoldi = Math.floor((parseD(r.muddat) - now) / 864e5);
  const n = Number(r.eslatmalar_soni || 0);
  let matn = null, holat = r.holat, eskal = false;
  if (r.holat === 'Юборилди') {
    if (soat >= H2) { eskal = true; holat = 'Қабул тасдиқланмади'; matn = \`⚠️ №\${r.xat_id} хат \${Math.round(soat)} соатдан бери қабул қилинмаган. Зудлик билан «✅ Қабул қилдим» тугмасини босинг.\`; }
    else if (soat >= H1) matn = \`🔔 Эслатма: №\${r.xat_id} хат қабул қилинганини тасдиқланг.\`;
  } else if (qoldi < 0 && !['Жавоб келди','Текширилмоқда'].includes(r.holat)) {
    holat = 'Муддати ўтди'; eskal = true; matn = \`⛔ №\${r.xat_id} хат ижро муддати (\${r.muddat}) ўтди. Маълумотни зудлик билан юборинг.\`;
  } else if (['Қабул қилинди','Ижрода','Қабул тасдиқланмади','Қайтарилди'].includes(r.holat) && KUNLAR.includes(qoldi)) {
    matn = \`⏳ Ижро жараёни: №\${r.xat_id} хат муддати \${r.muddat} (\${qoldi === 0 ? 'бугун' : qoldi + ' кун қолди'}). \${r.holat === 'Қайтарилди' ? 'Тузатилган файл ҳали келмаган.' : 'Жавоб ҳали келмаган.'}\`;
  }
  if (!matn || n >= MAX) continue;
  if (r.oxirgi_eslatma && (now - new Date(r.oxirgi_eslatma)) / 36e5 < 5) continue; // бир кунда 2 мартадан ортиқ эмас
  out.push({ json: { kalit: r.kalit, holat, eslatmalar_soni: n + 1, oxirgi_eslatma: now.toISOString(),
    _chat: o.telegram_chat_id, _email: [o.email_rasmiy, o.email_masul].filter(Boolean).join(','), _matn: matn } });
  if (eskal) adm.push(\`• \${o.ott_nomi || r.ott_id} — №\${r.xat_id}: \${holat}. Масъул: \${o.masul_fish || ''} \${o.telefon || ''}; захира: \${o.zaxira_kontakt || '—'}\`);
}
if (adm.length) out.push({ json: { _admin: true, _matn: '📞 <b>Қўнғироқ қилиш керак:</b>\\n' + adm.join('\\n') } });
return out;`),
  { name: 'Админ хабарими?', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json._admin }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  tgSend('NQAAE масъулига', '={{ $env.NQAAE_ADMIN_CHAT_ID }}', '={{ $json._matn }}', { dy: -120 }),
  tgSend('ОТТ: Telegram эслатма', '={{ $json._chat }}', '={{ $json._matn }}', { dy: 120 }),
  gmailSend('ОТТ: e-mail эслатма', '={{ $("Админ хабарими?").item.json._email }}', '=NQAAE эслатма: {{ $("Админ хабарими?").item.json._matn.slice(0, 60) }}', '=<p>{{ $("Админ хабарими?").item.json._matn }}</p><p>NQAAE автоматик хабарномаси.</p>', { dy: 120 }),
  code('Ҳисоблагичларни ажратиш', `return $('Админ хабарими?').all().filter(i => !i.json._admin).map(i => ({ json: { kalit: i.json.kalit, holat: i.json.holat, eslatmalar_soni: i.json.eslatmalar_soni, oxirgi_eslatma: i.json.oxirgi_eslatma } }));`, { dy: 120, executeOnce: true }),
  sheetUpsert('Ижро_ҳолати ни янгилаш', 'Ижро_ҳолати', 'kalit', { dy: 120 }),
], [
  ['Ҳар куни 09:00 ва 15:00', 'Ижро_ҳолати'], ['Ижро_ҳолати', 'ОТТ реестри'], ['ОТТ реестри', 'Созламалар'], ['Созламалар', 'Қоидаларни қўллаш'],
  ['Қоидаларни қўллаш', 'Админ хабарими?'], ['Админ хабарими?', 'NQAAE масъулига', 0], ['Админ хабарими?', 'ОТТ: Telegram эслатма', 1],
  ['ОТТ: Telegram эслатма', 'ОТТ: e-mail эслатма'], ['ОТТ: e-mail эслатма', 'Ҳисоблагичларни ажратиш'], ['Ҳисоблагичларни ажратиш', 'Ижро_ҳолати ни янгилаш'],
], '## WF3 — Назорат\n- 4 соатда қабул йўқ → эслатма; 24 соатда йўқ → «Қабул тасдиқланмади» + NQAAE га қўнғироқ рўйхати\n- Муддатгача 3 / 1 / 0 кун → ижро эслатмаси\n- Муддат ўтди → «Муддати ўтди» + эскалация\nИнтерваллар `Созламалар` варағидан ўқилади.');

/* ---------------- WF4: Жавоб файлини қабул қилиш ---------------- */
workflows.WF4_javob_qabul = wf('WF4 Жавоб файлини қабул қилиш (Telegram / e-mail)', [
  execTrigger('Telegram дан (WF0)'),
  { name: 'E-mail (IMAP)', type: 'n8n-nodes-base.emailReadImap', typeVersion: 2, credentials: CRED.imap, dy: 220,
    parameters: { mailbox: 'INBOX', postProcessAction: 'read', downloadAttachments: true, options: { customEmailConfig: '["UNSEEN", ["SUBJECT", "№"]]' } } },
  code('E-mail ни текислаш', `
return $input.all().map(i => {
  const j = i.json;
  const m = /№\\s*([\\w\\-\\/]+)/.exec(j.subject || '');
  const from = (/<([^>]+)>/.exec(j.from) || [null, j.from])[1].toLowerCase().trim();
  const key = Object.keys(i.binary || {}).find(k => /\\.xlsx?$/i.test(i.binary[k].fileName || ''));
  return { json: { manba: 'email', email: from, xat_raqam: m ? m[1] : null, file_name: key ? i.binary[key].fileName : null, _bin: key || null }, binary: key ? { data: i.binary[key] } : {} };
});`, { dy: 220 }),
  sheetRead('ОТТ реестри', 'ОТТ_реестр', { executeOnce: true }),
  sheetRead('Ижро_ҳолати', 'Ижро_ҳолати', { executeOnce: true }),
  code('ОТТ ва хатни аниқлаш', `
const reestr = $('ОТТ реестри').all().map(i => i.json);
const holat = $('Ижро_ҳолати').all().map(i => i.json);
const src = $('Telegram дан (WF0)').isExecuted ? $('Telegram дан (WF0)').all() : $('E-mail ни текислаш').all();
const out = [];
for (const it of src) {
  const s = { manba: 'telegram', ...it.json };
  const ott = s.manba === 'email'
    ? reestr.find(o => [o.email_rasmiy, o.email_masul].map(e => String(e).toLowerCase()).includes(s.email))
    : reestr.find(o => String(o.telegram_chat_id) === String(s.chat_id));
  if (!ott) { out.push({ json: { _xabar: true, ...s, matn: '⛔ Юборувчи NQAAE реестрида топилмади. Фақат рўйхатдан ўтган масъул юбора олади.' } }); continue; }
  const ochiq = holat.filter(h => h.ott_id === ott.ott_id && !['Қабул қилинди (якунланди)'].includes(h.holat));
  let xat = null;
  if (s.tur === 'javob_tanlov') { // тугма орқали танланган хат: token = xat_id
    xat = ochiq.find(h => h.xat_id === s.token);
    out.push({ json: { _xabar: true, _tanlandi: true, chat_id: s.chat_id, kalit: xat?.kalit, kutilayotgan_xat: xat?.xat_id,
      matn: xat ? \`👍 Энди №\${xat.xat_id} хат учун Excel файлни юборинг.\` : 'Хат топилмади.' } });
    continue;
  }
  if (!s.file_name || !/\\.xlsx$/i.test(s.file_name)) { out.push({ json: { _xabar: true, ...s, matn: '⛔ Фақат .xlsx форматидаги Excel шаблон қабул қилинади.' } }); continue; }
  const raqam = s.xat_raqam || (/№\\s*([\\w\\-\\/]+)/.exec(s.caption || '') || [])[1];
  xat = raqam ? ochiq.find(h => h.xat_id === raqam) : (ochiq.length === 1 ? ochiq[0] : ochiq.find(h => h.kutilayotgan_fayl === 'ҳа'));
  if (!xat) {
    if (s.manba === 'telegram' && ochiq.length > 1) { out.push({ json: { _xabar: true, _tanlov: true, chat_id: s.chat_id, ochiq: ochiq.map(h => h.xat_id), matn: 'Бу файл қайси хатга жавоб? Хатни танланг ва файлни қайта юборинг:' } }); continue; }
    out.push({ json: { _xabar: true, ...s, matn: 'ℹ️ Сизда очиқ хат топилмади ёки хат рақами аниқланмади. Мавзуда №<хат рақами> ни сақланг.' } }); continue;
  }
  out.push({ json: { ...s, ott_id: ott.ott_id, ott_nomi: ott.ott_nomi, chat_id: ott.telegram_chat_id, email: [ott.email_rasmiy, ott.email_masul].filter(Boolean).join(','),
    xat_id: xat.xat_id, kalit: xat.kalit, urinish: Number(xat.urinishlar_soni || 0) + 1 }, binary: it.binary });
}
return out;`),
  { name: 'Файлми ёки хабар?', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json._xabar }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  tgSend('Хабар (TG)', '={{ $json.chat_id }}', '={{ $json.matn }}', { dy: -160 }),
  { name: 'Манба Telegram ми?', type: 'n8n-nodes-base.if', typeVersion: 2.2, dy: 120, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $json.manba }}', rightValue: 'telegram', operator: { type: 'string', operation: 'equals' } }] }, options: {} } },
  { name: 'Telegram файлни юклаб олиш', type: 'n8n-nodes-base.telegram', typeVersion: 1.2, credentials: CRED.tg, dy: 40,
    parameters: { resource: 'file', fileId: '={{ $json.file_id }}', download: true, additionalFields: {} } },
  code('Файлни тайёрлаш', `
// Telegram дан юклаб олинган ёки e-mail иловаси — иккаласи ҳам binary.data да
return $input.all().map((i, n) => ({ json: $('ОТТ ва хатни аниқлаш').all().filter(x => !x.json._xabar)[n]?.json || i.json, binary: i.binary }));`, { dy: 120 }),
  { name: 'Drive га сақлаш', type: 'n8n-nodes-base.googleDrive', typeVersion: 3, credentials: CRED.drive, dy: 120,
    parameters: { name: '={{ $("Файлни тайёрлаш").item.json.xat_id.replace(/\\W/g, "_") }}_{{ $("Файлни тайёрлаш").item.json.ott_id }}_urinish{{ $("Файлни тайёрлаш").item.json.urinish }}.xlsx',
      driveId: { __rl: true, mode: 'list', value: 'My Drive' }, folderId: { __rl: true, mode: 'id', value: '={{ $env.NQAAE_DRIVE_FOLDER_ID }}' }, options: {} } },
  code('Ҳолат: Жавоб келди', `
const s = $('Файлни тайёрлаш').item.json;
return [{ json: { kalit: s.kalit, holat: 'Жавоб келди', javob_vaqti: new Date().toISOString(), urinishlar_soni: s.urinish, oxirgi_fayl: $json.webViewLink || $json.id, kutilayotgan_fayl: '' } }];`, { dy: 120 }),
  sheetUpsert('Ижро_ҳолати ни янгилаш', 'Ижро_ҳолати', 'kalit', { dy: 120 }),
  tgSend('ОТТ: файл қабул қилинди', '={{ $("Файлни тайёрлаш").item.json.chat_id }}', '=📥 №{{ $("Файлни тайёрлаш").item.json.xat_id }} хат бўйича файл қабул қилинди ({{ $("Файлни тайёрлаш").item.json.urinish }}-уриниш). Текширилмоқда — натижа бир неча дақиқада келади.', { dy: 120 }),
  { name: 'Файл билан маълумот', type: 'n8n-nodes-base.merge', typeVersion: 3, dy: 120, parameters: { mode: 'chooseBranch', useDataOfInput: 1 } },
  execWf('→ WF5 текшириш', 'WF5_ID', { dy: 120 }),
], [
  ['Telegram дан (WF0)', 'ОТТ реестри'], ['E-mail (IMAP)', 'E-mail ни текислаш'], ['E-mail ни текислаш', 'ОТТ реестри'],
  ['ОТТ реестри', 'Ижро_ҳолати'], ['Ижро_ҳолати', 'ОТТ ва хатни аниқлаш'], ['ОТТ ва хатни аниқлаш', 'Файлми ёки хабар?'],
  ['Файлми ёки хабар?', 'Хабар (TG)', 0], ['Файлми ёки хабар?', 'Манба Telegram ми?', 1],
  ['Манба Telegram ми?', 'Telegram файлни юклаб олиш', 0], ['Манба Telegram ми?', 'Файлни тайёрлаш', 1],
  ['Telegram файлни юклаб олиш', 'Файлни тайёрлаш'], ['Файлни тайёрлаш', 'Drive га сақлаш'], ['Drive га сақлаш', 'Ҳолат: Жавоб келди'], ['Ҳолат: Жавоб келди', 'Ижро_ҳолати ни янгилаш'],
  ['Ижро_ҳолати ни янгилаш', 'ОТТ: файл қабул қилинди'], ['Файлни тайёрлаш', 'Файл билан маълумот'], ['ОТТ: файл қабул қилинди', 'Файл билан маълумот'],
  ['Файл билан маълумот', '→ WF5 текшириш'],
], '## WF4 — Жавобни қабул қилиш\nTelegram га юборилган `.xlsx` ёки e-mail жавобидаги илова (мавзуда `№<хат рақами>`). Юборувчи реестр орқали аниқланади; бир нечта очиқ хат бўлса — бот тугмалар билан сўрайди. Файл Drive га `<хат>_<ОТТ>_urinishN.xlsx` номи билан сақланади ва WF5 га узатилади.');
workflows.WF4_javob_qabul.connections['ОТТ: файл қабул қилинди'].main[0][0].index = 1;

/* ---------------- WF5: Автоматик текшириш ---------------- */
workflows.WF5_tekshirish = wf('WF5 Маълумотни автоматик текшириш', [
  execTrigger('WF4 дан'),
  { name: 'Excel ни ўқиш', type: 'n8n-nodes-base.extractFromFile', typeVersion: 1, parameters: { operation: 'xlsx', binaryPropertyName: 'data', options: { sheetName: schema.varaq, headerRow: true, includeEmptyCells: true, rawData: false } } },
  { name: 'Шаблон версиясини ўқиш', type: 'n8n-nodes-base.extractFromFile', typeVersion: 1, dy: 200, parameters: { operation: 'xlsx', binaryPropertyName: 'data', options: { sheetName: 'Созлама', headerRow: false, includeEmptyCells: true } } },
  { name: 'Бирлаштириш', type: 'n8n-nodes-base.merge', typeVersion: 3, parameters: { mode: 'append' } },
  code('Қоидалар бўйича текшириш', `// ↓ n8n/validation.js дан автоматик жойланган (tools/build_workflows.js)
${validationSrc}
const SCHEMA = ${JSON.stringify(schema)};
// ---------------------------------------------------------------
const meta = $('WF4 дан').first().json;
const rows = $('Excel ни ўқиш').all().map(i => i.json);
const cfgRows = $('Шаблон версиясини ўқиш').all().map(i => i.json);
const verRow = cfgRows.find(r => Object.values(r)[0] === 'versiya');
const versiya = verRow ? Object.values(verRow)[1] : 'топилмади';
const natija = validate(rows, SCHEMA, { ott_id: meta.ott_id, versiya });
const maks = SCHEMA.maks_urinish;
const matn = xatolarMatni(natija, { xat_raqami: meta.xat_id, urinish: meta.urinish, maks_urinish: maks });
const qolda = !natija.yaroqli && meta.urinish >= maks;
return [{ json: { ...meta, yaroqli: natija.yaroqli, xatolar_soni: natija.xatolar.length, xatolar: natija.xatolar, qatorlar_soni: natija.qatorlar_soni,
  matn: matn + (qolda ? '\\n\\nУринишлар тугади — файл NQAAE масъули томонидан қўлда кўриб чиқилади.' : ''), qolda, rows } }];`),
  sheetAppend('Текшириш_натижалари', 'Текшириш_натижалари', { parameters: undefined }),
  { name: 'Хатосизми?', type: 'n8n-nodes-base.if', typeVersion: 2.2, parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $("Қоидалар бўйича текшириш").first().json.yaroqli }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  code('Йиғма қаторлари', `
const s = $('Қоидалар бўйича текшириш').first().json;
const now = new Date().toISOString();
return s.rows.filter(r => Object.values(r).some(v => String(v ?? '').trim() !== '')).map(r => ({ json: { xat_id: s.xat_id, ott_id: s.ott_id, qabul_vaqti: now, ...r } }));`, { dy: -160 }),
  sheetAppend('Йиғма га қўшиш', 'Йиғма', { dy: -160 }),
  code('Ҳолат: якунланди', `const s = $('Қоидалар бўйича текшириш').first().json; return [{ json: { kalit: s.kalit, holat: 'Қабул қилинди (якунланди)', yakun_vaqti: new Date().toISOString(), xatolar_soni: 0 } }];`, { dy: -160, executeOnce: true }),
  code('Ҳолат: қайтарилди', `const s = $('Қоидалар бўйича текшириш').first().json; return [{ json: { kalit: s.kalit, holat: s.qolda ? 'Қўлда текширув' : 'Қайтарилди', qaytarilgan_vaqt: new Date().toISOString(), xatolar_soni: s.xatolar_soni } }];`, { dy: 160 }),
  sheetUpsert('Ижро_ҳолати (якун)', 'Ижро_ҳолати', 'kalit', { dy: -160 }),
  sheetUpsert('Ижро_ҳолати (қайтариш)', 'Ижро_ҳолати', 'kalit', { dy: 160 }),
  tgSend('ОТТ: Telegram натижа', '={{ $("Қоидалар бўйича текшириш").first().json.chat_id }}', '={{ $("Қоидалар бўйича текшириш").first().json.matn }}', { position: [3040, 300] }),
  gmailSend('ОТТ: e-mail натижа', '={{ $("Қоидалар бўйича текшириш").first().json.email }}', '=NQAAE: №{{ $("Қоидалар бўйича текшириш").first().json.xat_id }} — текшириш натижаси', '=<pre style="font-family:sans-serif;white-space:pre-wrap">{{ $("Қоидалар бўйича текшириш").first().json.matn }}</pre>', { position: [3280, 300] }),
  { name: 'Қўлда текширув керакми?', type: 'n8n-nodes-base.if', typeVersion: 2.2, position: [3520, 300], parameters: { conditions: { options: { typeValidation: 'loose' }, combinator: 'and',
    conditions: [{ leftValue: '={{ $("Қоидалар бўйича текшириш").first().json.qolda }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }] }, options: {} } },
  tgSend('NQAAE: қўлда текширув', '={{ $env.NQAAE_ADMIN_CHAT_ID }}', '=🧾 {{ $("Қоидалар бўйича текшириш").first().json.ott_nomi }} — №{{ $("Қоидалар бўйича текшириш").first().json.xat_id }}: {{ $("Қоидалар бўйича текшириш").first().json.urinish }} уринишдан кейин ҳам {{ $("Қоидалар бўйича текшириш").first().json.xatolar_soni }} та хато. Қўлда кўриб чиқинг.', { position: [3760, 300] }),
], [
  ['WF4 дан', 'Excel ни ўқиш'], ['WF4 дан', 'Шаблон версиясини ўқиш'], ['Excel ни ўқиш', 'Бирлаштириш'], ['Шаблон версиясини ўқиш', 'Бирлаштириш'],
  ['Бирлаштириш', 'Қоидалар бўйича текшириш'], ['Қоидалар бўйича текшириш', 'Текшириш_натижалари'], ['Текшириш_натижалари', 'Хатосизми?'],
  ['Хатосизми?', 'Йиғма қаторлари', 0], ['Йиғма қаторлари', 'Йиғма га қўшиш'], ['Йиғма га қўшиш', 'Ҳолат: якунланди'], ['Ҳолат: якунланди', 'Ижро_ҳолати (якун)'],
  ['Хатосизми?', 'Ҳолат: қайтарилди', 1], ['Ҳолат: қайтарилди', 'Ижро_ҳолати (қайтариш)'],
  ['Ижро_ҳолати (якун)', 'ОТТ: Telegram натижа'], ['Ижро_ҳолати (қайтариш)', 'ОТТ: Telegram натижа'],
  ['ОТТ: Telegram натижа', 'ОТТ: e-mail натижа'], ['ОТТ: e-mail натижа', 'Қўлда текширув керакми?'], ['Қўлда текширув керакми?', 'NQAAE: қўлда текширув', 0],
], '## WF5 — Автоматик текшириш (асосий вазифа)\nҚоидалар: тузилма, шаблон версияси, мажбурий майдонлар, формат (сана, сон, телефон, e-mail, СТИР), рўйхатдан қиймат, мантиқий (йиғинди, сана тартиби), такрорлар, ОТТ коди мослиги.\n\nКод `n8n/validation.js` дан олинган (тестлар: `npm test`). Қоидалар `config/shablon_qoidalari.json` да — ўзгартиргач `npm run build` ни ишга туширинг.');
// Текшириш_натижалари: махсус устунлар
workflows.WF5_tekshirish.nodes.find((n) => n.name === 'Текшириш_натижалари').parameters = {
  operation: 'append', documentId: { __rl: true, mode: 'id', value: SHEET }, sheetName: { __rl: true, mode: 'name', value: 'Текшириш_натижалари' },
  columns: { mappingMode: 'defineBelow', value: {
    vaqt: '={{ $now.toISO() }}', xat_id: '={{ $json.xat_id }}', ott_id: '={{ $json.ott_id }}', urinish: '={{ $json.urinish }}',
    fayl: '={{ $json.file_name }}', qatorlar_soni: '={{ $json.qatorlar_soni }}', xatolar_soni: '={{ $json.xatolar_soni }}',
    xatolar: '={{ $json.xatolar.map(x => (x.qator ? x.qator + "-қ, " : "") + (x.ustun ? x.ustun + ": " : "") + x.xabar).join("\\n").slice(0, 45000) }}',
    natija: '={{ $json.yaroqli ? "Қабул қилинди" : ($json.qolda ? "Қўлда текширув" : "Қайтарилди") }}' } }, options: {},
};
workflows.WF5_tekshirish.connections['Шаблон версиясини ўқиш'].main[0][0].index = 1;

/* ---------------- WF6: Ҳисоботлар ---------------- */
workflows.WF6_hisobot = wf('WF6 Ҳисоботлар ва бот буйруқлари', [
  schedule('Ҳар куни 18:00', '0 18 * * 1-6'),
  execTrigger('Бот буйруғи (WF0)'),
  sheetRead('Ижро_ҳолати', 'Ижро_ҳолати', { executeOnce: true }),
  sheetRead('ОТТ реестри', 'ОТТ_реестр', { executeOnce: true }),
  code('Ҳисобот матни', `
const buyruq = $('Бот буйруғи (WF0)').isExecuted ? $('Бот буйруғи (WF0)').first().json : null;
const nomi = Object.fromEntries($('ОТТ реестри').all().map(i => [i.json.ott_id, i.json.ott_nomi]));
let rows = $('Ижро_ҳолати').all().map(i => i.json);
const chat = buyruq ? buyruq.chat_id : $env.NQAAE_REPORT_CHAT_ID;
// Буйруқлар фақат NQAAE ходимлари учун (Созламалар/env даги рўйхат)
const ruxsat = String($env.NQAAE_STAFF_CHAT_IDS || $env.NQAAE_ADMIN_CHAT_ID).split(',');
if (buyruq && !ruxsat.includes(String(buyruq.chat_id))) return [{ json: { chat, matn: '⛔ Бу буйруқ фақат NQAAE ходимлари учун.' } }];
const [cmd, arg] = buyruq ? buyruq.buyruq.split(/\\s+/) : ['/kunlik'];
if (cmd === '/holat' && arg) rows = rows.filter(r => r.xat_id === arg);
if (cmd === '/qarzdorlar') rows = rows.filter(r => !['Қабул қилинди (якунланди)'].includes(r.holat));
if (cmd === '/eslatma' && arg) return [{ json: { chat, matn: \`ℹ️ \${arg} учун навбатдан ташқари эслатма WF3 нинг кейинги ишга тушишида юборилади (ёки WF3 ни қўлда ишга туширинг).\` } }];
const byXat = {};
for (const r of rows) (byXat[r.xat_id] ??= []).push(r);
const tartib = ['Юборилди','Етказилмади','Қабул тасдиқланмади','Қабул қилинди','Ижрода','Жавоб келди','Қайтарилди','Қўлда текширув','Муддати ўтди','Қабул қилинди (якунланди)'];
const bloklar = Object.entries(byXat).map(([xat, rs]) => {
  const c = {}; rs.forEach(r => (c[r.holat] ??= []).push(nomi[r.ott_id] || r.ott_id));
  const yak = (c['Қабул қилинди (якунланди)'] || []).length;
  const satr = tartib.filter(h => c[h]).map(h => \`  • \${h}: <b>\${c[h].length}</b>\${h !== 'Қабул қилинди (якунланди)' && c[h].length <= 8 ? ' — ' + c[h].join(', ') : ''}\`);
  return \`📌 <b>№\${xat}</b> — якунланди \${yak}/\${rs.length} (\${Math.round(yak / rs.length * 100)}%)\\n\${satr.join('\\n')}\`;
});
const sarlavha = cmd === '/qarzdorlar' ? '📋 <b>Ижро этмаганлар</b>' : '📊 <b>NQAAE — ОТТ хатлари ижроси</b> (' + new Date().toLocaleDateString('ru-RU') + ')';
return [{ json: { chat, matn: (sarlavha + '\\n\\n' + (bloklar.join('\\n\\n') || 'Маълумот йўқ')).slice(0, 4000) } }];`),
  tgSend('Ҳисоботни юбориш', '={{ $json.chat }}', '={{ $json.matn }}'),
], [
  ['Ҳар куни 18:00', 'Ижро_ҳолати'], ['Бот буйруғи (WF0)', 'Ижро_ҳолати'], ['Ижро_ҳолати', 'ОТТ реестри'],
  ['ОТТ реестри', 'Ҳисобот матни'], ['Ҳисобот матни', 'Ҳисоботни юбориш'],
], '## WF6 — Ҳисоботлар\nКунлик 18:00 да NQAAE гуруҳига ҳар бир хат бўйича ҳолатлар кесими. Бот буйруқлари (фақат NQAAE ходимлари): `/holat <хат>`, `/qarzdorlar`, `/eslatma <ott_id>`.\nЯкуний йиғма — `Йиғма` варағидан (Google Sheets → File → Download → xlsx ёки фильтр бўйича).');

for (const [file, data] of Object.entries(workflows)) {
  fs.writeFileSync(path.join(OUT, `${file}.json`), JSON.stringify(data, null, 2) + '\n');
  console.log('✓ n8n/' + file + '.json', `(${data.nodes.length} node)`);
}
