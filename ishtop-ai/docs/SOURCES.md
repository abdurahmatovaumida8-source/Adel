# Vakansiya manbalari — huquqiy va texnik tahlil

> Tekshirilgan sana: **2026-11-25**. Tekshiruv bulut serverdan (AQSh, AWS IAD) o'tkazildi — ba'zi saytlar xorijiy IP'larni bloklaydi, bu alohida belgilangan.
> Qoida (prompt §4.2): avval rasmiy API → bo'lmasa robots.txt + shartlar → ruxsat bo'lsa ehtiyotkor o'qish → taqiq bo'lsa adapter yaratilmaydi. CAPTCHA aylanib o'tish, login orqasidagi sahifalar, kontaktlarni ommaviy yig'ish — taqiqlangan.

## Xulosa jadvali

| Manba | Rasmiy API | robots.txt | Tanlangan yo'l | Holat |
|---|---|---|---|---|
| **hh.uz** | ✅ Bor — `api.hh.ru` (OpenAPI), `host=hh.uz` | HTML skreyping AI-botlar uchun **taqiqlangan** | Faqat rasmiy API, **ilova tokeni bilan** | 🟡 Token kerak (`HH_CLIENT_ID/SECRET`) |
| **vacancy.gov.uz** | ❌ Hujjatlashtirilgan ochiq API yo'q (faqat SPA'ning ichki backend'i) | Fayl yo'q (SPA HTML qaytaradi) | Operatordan **rasmiy ruxsat / ma'lumot almashish** so'rash; ruxsatgacha adapter o'chiq | 🟠 Ruxsat kutilmoqda |
| **olx.uz** | ❓ Ommaviy partner API topilmadi (developer.olx.uz ochilmadi) | ❓ Tekshirib bo'lmadi — CloudFront 403 (geo-blok) | O'zbekiston IP'sidan qayta tekshirish; hozircha adapter yaratilmaydi | 🔴 Tekshirilmadi |
| data.gov.uz | ❓ | ❓ | Ulanish uzildi (`Connection reset`) — geo-blok ehtimoli | 🔴 Tekshirilmadi |

---

## 1. hh.uz (HeadHunter)

**Rasmiy API:** `https://api.hh.ru` — hujjat: `github.com/hhru/api`, spetsifikatsiya: `https://api.hh.ru/openapi/specification/public` (yuklab olindi va o'qildi).

Faktlar (manbadan iqtibos bilan):
- `GET /vacancies` (qidiruv) README'da faqat **client** va **employer** belgilari bilan — anonim emas.
  Spetsifikatsiyadan: *"Если не передан токен авторизации, то после первого запроса будет предложено пройти капчу."*
- Anonim so'rov tekshirildi: `GET https://api.hh.ru/vacancies?host=hh.uz&area=97` → **HTTP 403** `{"errors":[{"type":"forbidden"}]}`.
- Ma'lumotnomalar anonim ishlaydi: `GET /areas/97` → 200, `"name":"Узбекистан"`, **120 ta** shahar/tuman bevosita `97` ostida (viloyat darajasi yo'q — viloyatga xaritalash o'zimizda qilinadi).
- `host` parametri enum: `hh.ru, rabota.by, hh1.az, hh.uz, hh.kz, headhunter.ge, headhunter.kg`. Muhim: *"выбор регионального сайта … не ограничивает список вакансиями данного региона. Чтобы ограничить список по региону, используйте параметр area."* → har doim `host=hh.uz&area=97`.
- Sarlavha: `User-Agent` yoki `HH-User-Agent` majburiy, format `MyApp/1.0 (my-app-feedback@example.com)`; yo'q bo'lsa `400`.
- Ilova tokeni: `POST /token`, `grant_type=client_credentials`, `client_id`, `client_secret` (dev.hh.ru/admin'da ro'yxatdan o'tkazilgan ilova). Token bir marta olinadi; qayta so'ralsa eskisi bekor bo'ladi.
- Cheklov: pagination chuqurligi ≤ **2000** natija (`per_page` ≤ 100). Ko'proq kerak bo'lsa — filtrlarni (`professional_role`, `date_from`, `area`) bo'lib so'rash.
- `GET /vacancies/{id}` — 403 = captcha, 429 = juda ko'p so'rov.

**robots.txt** (`https://hh.uz/robots.txt`, 171 qator): `ClaudeBot`, `Claude-Web`, `Anthropic-ai`, `GPTBot`, `CCBot` va boshqa AI-botlar uchun `Disallow: /vacancy/*`; `User-agent: *` uchun `Disallow: *?*` (barcha qidiruv sahifalari).
→ **HTML skreyping qilinmaydi.** Faqat rasmiy API.

**Qaror:** adapter `hh-uz` faqat `HH_ACCESS_TOKEN` (yoki `HH_CLIENT_ID`+`HH_CLIENT_SECRET` orqali avtomatik olish) bo'lganda yoqiladi. Token bo'lmasa `healthCheck()` → `{ ok:false, note:"o'chirilgan: token kerak" }`, platforma ishlashda davom etadi.
**Sizdan kerak:** dev.hh.ru'da ilova ro'yxatdan o'tkazish (ilova nomi talablari: `dev.hh.ru/articles/apps`) va akademiya nomidan aloqa emaili. hh brend-materiallaridan foydalanish talablari: `hh.ru/article/brandmaterials`.

---

## 2. vacancy.gov.uz (Davlat fuqarolik xizmatchilari vakant lavozimlarining yagona ochiq portali)

Faktlar:
- Sayt — Angular SPA. `https://vacancy.gov.uz/robots.txt` → 200, lekin tarkibi SPA'ning `index.html`i (ya'ni robots.txt **mavjud emas**).
- JS bundle (`main-F2BWMPTA.js`, `chunk-L5S3WEPM.js`) tahlili: backend manzillari
  `API_BASE_VACANCY_URL = https://vacancy.gov.uz`, `API_BASE_URL = https://hrm.gov.uz` (test muhit: `vacancy.argos.uz`, `hrm.argos.uz`).
  Masalan `POST /api/Vacancy/HRMVacancy/GetOpenVacancies`, `/api/Vacancy/Sp/MainPageStatistic`, `/api/Vacancy/Sp/GetRegions`.
- Bu endpointlar **hech qayerda ochiq API sifatida hujjatlashtirilmagan**, Swagger/ochiq ma'lumotlar havolasi topilmadi. Ular davlat HR tizimining (hrm.gov.uz, OneID orqali kirish) ichki interfeysi.
- Ishlab chiquvchi: "Argos" (`t.me/vacancy_argos`), Uzinfocom havolasi bor.

**Baholash:** robots.txt taqiqlamaydi, lekin hujjatlashtirilmagan ichki API'dan ruxsatsiz foydalanish — davlat axborot tizimi bilan ishlash, huquqiy xavf va har qanday yangilanishda buzilish xavfi bor. §0 "taxmin qilma" va §4.2-1 "avval rasmiy yo'l" tamoyillariga ko'ra:

**Qaror (tavsiya):**
1. Portal operatoriga (Davlat xizmatini rivojlantirish agentligi / Argos) **rasmiy xat**: ochiq vakansiyalarni API yoki ochiq ma'lumotlar (data.gov.uz) orqali olishga ruxsat so'rash. Akademiya — ta'lim muassasasi sifatida bitiruvchilarni ishga joylashtirish maqsadi kuchli asos.
2. Ruxsat kelguncha adapter **shablon holida, o'chirilgan** turadi (`healthCheck` → "ruxsat kutilmoqda").
3. Muqobil (sizning qaroringiz bilan): faqat ommaviy vakansiya sahifalarini Playwright bilan sekin (≥3 s, 6 soat kesh) o'qish va `source_url` bilan asl e'longa yo'naltirish.

Davlat vakansiyalari UI'da "Davlat xizmati" belgisi bilan (`is_government=true`).

---

## 3. olx.uz — "Ish" (Работа) bo'limi

Faktlar:
- `https://olx.uz/robots.txt` → 301 → `https://www.olx.uz/robots.txt` → **403** (`server: CloudFront`, `Request blocked`). Brauzer User-Agent bilan ham 403.
- `https://www.olx.uz/` va `https://developer.olx.uz/` → 403.
- Sabab: CloudFront bizning server IP'sini (AQSh) bloklaydi. **robots.txt va foydalanish shartlarini o'qib bo'lmadi.**

**Qaror:** tekshirilmagan manba uchun adapter yaratilmaydi (§0, §4.2). Keyingi qadam:
- O'zbekistondagi kompyuterdan `https://www.olx.uz/robots.txt` va "Foydalanish shartlari" sahifasini ochib, matnni menga yuborishingiz yoki loyiha O'zbekiston serverida ishga tushganda qayta tekshirish.
- OLX partner API olx.uz uchun mavjudmi va u boshqalarning e'lonlarini o'qishga ruxsat beradimi — **tekshirilmadi** (developer.olx.uz 403). OLX Uzbekistan bilan to'g'ridan-to'g'ri hamkorlik so'rovi eng ishonchli yo'l.
- Telefon raqamlari hech qachon yig'ilmaydi; foydalanuvchi asl e'longa yo'naltiriladi.

---

## 4. data.gov.uz (ochiq ma'lumotlar portali)
`https://data.gov.uz/` → `curl: (35) Recv failure: Connection reset by peer` (geo-blok ehtimoli). Vakansiya datasetlari bor-yo'qligi **tekshirilmadi**. O'zbekiston IP'sidan qayta tekshirish kerak.

## 5. Kelajak manbalari (shablon)
ishplus.uz, Telegram ochiq kanallari (faqat rasmiy Bot API, kanal admin ruxsati bilan), kompaniya karyera sahifalari — 4-bosqichda `SourceAdapter` shabloni bilan.

## 6. Umumiy texnik qoidalar (barcha adapterlar)
- `User-Agent: IshTopAI/<versiya> (<aloqa email>)` — email `.env` dan (`CRAWLER_CONTACT_EMAIL`).
- So'rovlar orasida ≥ 2–3 s, bir URL 6 soatda ≤ 1 marta (Redis kesh).
- Har bir vakansiyada `source_url` majburiy.
- Adapter xatosi butun yig'ishni to'xtatmaydi; admin panelda ogohlantirish.
