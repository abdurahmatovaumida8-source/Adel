# NQAAE → ОТТ хатлари: юбориш, қабул назорати ва маълумотларни автоматик текшириш

n8n + Google Sheets + Telegram бот + Gmail асосидаги автоматлаштириш.
**Батафсил сценарий:** [`docs/ssenariy.md`](docs/ssenariy.md) · **Схемалар:** [`docs/sxema.md`](docs/sxema.md)

## 1. Таркиби

| Файл | Нима |
|---|---|
| `docs/ssenariy.md` | Иш реглементи: роллар, қадамлар, ҳолатлар, вақт жадвали, хавфсизлик, жорий этиш |
| `docs/sxema.md` | Mermaid схемалар (жараён, ҳолатлар, WF боғлиқлиги) |
| `n8n/WF0…WF6.json` | n8n га импорт қилинадиган 7 та workflow |
| `n8n/validation.js` | Текшириш қоидалари (WF5 га автоматик жойланади) |
| `config/shablon_qoidalari.json` | Excel шаблон устунлари ва қоидалари — **хат/шаблонга мослаштириладиган ягона жой** |
| `templates/javob_shabloni.xlsx` | ОТТларга юбориладиган Excel шаблон (рўйхатлар, йўриқнома, яширин версия) |
| `templates/xabarlar.md` | Барча хабар матнлари |
| `sheets/tuzilma.md`, `sheets/csv/*.csv` | Google Sheets варақлари ва сарлавҳалари |
| `tests/` | Тестлар ва намуна (тўғри/хато) Excel файллар |
| `tools/` | Генераторлар: шаблон, workflow'лар |

| Workflow | Триггер | Вазифа |
|---|---|---|
| WF0 Telegram бот | Telegram | Ягона кириш нуқтаси, ОТТ масъулларини рўйхатдан ўтказиш, йўналтириш |
| WF1 Юбориш | ҳар 5 дақ. | «Юборишга тайёр» хатларни Telegram + e-mail орқали юбориш |
| WF2 Қабул | тугма / e-mail ҳавола | Қабул/ижрони қайд этиш, тасдиқ хабарномаси |
| WF3 Назорат | 09:00, 15:00 | Эслатмалар, эскалация, муддати ўтганлар |
| WF4 Жавоб | Telegram файл / IMAP | Файлни қабул қилиш, Drive га сақлаш |
| WF5 Текшириш | WF4 | 14 қоида, қайтариш ёки Йиғма га қўшиш |
| WF6 Ҳисобот | 18:00 / бот буйруғи | Кунлик ҳисобот, `/holat`, `/qarzdorlar` |

## 2. Тез бошлаш (ишлаб чиқувчи учун)

```bash
cd ott-xat-avtomatizatsiya
```
```bash
npm test
```
```bash
npm run build
```
`npm run build` — `config/shablon_qoidalari.json` ёки `n8n/validation.js` ўзгарганда шаблон ва workflow'ларни қайта яратади (Python 3 + `openpyxl` талаб қилинади).

## 3. n8n да ишга тушириш

1. **Sheets**: янги Google Sheets яратинг, `sheets/csv/` даги ҳар бир файлни шу номли варақ сифатида импорт қилинг. `ОТТ_реестр` ни тўлдиринг.
2. **Drive**: `templates/javob_shabloni.xlsx` ни юкланг (ҳаволаси → `Хатлар.shablon_url`), ОТТ жавоблари учун папка яратинг.
3. **Credentials** (n8n → Credentials): Telegram API (bot token), Google Sheets OAuth2, Google Drive OAuth2, Gmail OAuth2, IMAP. Импортдан кейин ҳар бир node да `SET_ME` ўрнига танланг.
4. **Environment** (n8n сервери): 
   ```
   NQAAE_SHEET_ID=<Sheets ID>
   NQAAE_DRIVE_FOLDER_ID=<Жавоблар папкаси ID>
   NQAAE_ADMIN_CHAT_ID=<NQAAE масъули chat_id>
   NQAAE_REPORT_CHAT_ID=<раҳбарият гуруҳи chat_id>
   NQAAE_STAFF_CHAT_IDS=<бот буйруқлари рухсат этилган chat_id лар, вергул билан>
   N8N_PUBLIC_URL=https://<n8n домени>
   WF2_ID=… WF4_ID=… WF5_ID=… WF6_ID=…   # импортдан кейинги workflow ID лари
   N8N_BLOCK_ENV_ACCESS_IN_NODE=false
   GENERIC_TIMEZONE=Asia/Tashkent
   ```
5. **Импорт тартиби**: WF5 → WF2 → WF4 → WF6 → WF0 → WF1 → WF3 (чақириладиганлар аввал, ID ларни env га ёзиб боринг). Кейин барчасини **Active** қилинг.
6. **Пилот**: 2 та синов ОТТ билан тўлиқ цикл — `tests/fixtures/namuna_xato.xlsx` (11 та хато қайтиши керак) ва `namuna_togri.xlsx` (қабул қилиниши керак).

> ⚠️ Workflow'лар n8n 1.x node версиялари учун ёзилган, тузилмаси ва коди автоматик тестланган, лекин ҳақиқий n8n серверида ишга туширилмаган. Импортдан кейин ҳар бир node ни бир марта очиб, credentials ва варақ/устун мосламаларини текширинг — пилот босқичи айнан шу учун.

## 4. Бошқа хат учун шаблонни ўзгартириш

1. `config/shablon_qoidalari.json` да устунлар (`nomi`, `turi`: `matn|son|butun|sana|telefon|email|royxat|ott_kodi`, `majburiy`, `min/max`, `andoza`, `qiymatlar`) ва `mantiqiy_qoidalar` ни ўзгартиринг, `versiya` ни оширинг.
2. `npm run build && npm test`.
3. Янги `templates/javob_shabloni.xlsx` ва `n8n/WF5_tekshirish.json` ни қайта юкланг/импорт қилинг; `Йиғма` варағи сарлавҳасини `sheets/csv/Йиғма.csv` бўйича янгиланг.
