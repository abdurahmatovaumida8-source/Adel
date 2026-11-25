# Qarorlar jurnali

Format: `ID · sana · qaror — sabab`.

## 1-bosqich (Tadqiqot) — 2026-11-25

- **D-001 · Joylashuv.** Loyiha `Adel` reposida `ishtop-ai/` papkasida — sabab: repo README'sida akademiya platformasi g'oyasi bor, aralashmasin.
- **D-002 · hh.uz faqat rasmiy API orqali.** `api.hh.ru` + ilova tokeni (`client_credentials`), `host=hh.uz&area=97` — sabab: anonim qidiruv 403, robots.txt AI-botlarga `/vacancy/*` ni taqiqlaydi. Token bo'lmasa adapter o'chiq.
- **D-003 · vacancy.gov.uz — ruxsat kutiladi.** Ochiq API yo'q, faqat hujjatlashtirilmagan ichki backend (`hrm.gov.uz`). Operatorga rasmiy so'rov tavsiya etiladi; adapter shablon holida, o'chiq.
- **D-004 · olx.uz — adapter yaratilmaydi (hozircha).** robots.txt va shartlar CloudFront geo-bloki sababli o'qilmadi; O'zbekiston IP'sidan tekshiruvdan keyin qayta ko'riladi.
- **D-005 · Dizayn.** nqaae.uz rang/radius/soya tokenlari olinadi; shrift "alex" o'rniga **Inter** (ochiq litsenziya, kirill+lotin). Logotip va nom ko'chirilmaydi.
- **D-006 · Accessibility tuzatishlari.** `#697D9F` → `#5A6C8C` (muted matn), gradient tugmada matn ≥18px bold yoki to'qroq gradient — WCAG AA uchun.
- **D-007 · Lokalizatsiya.** O'RQ-1125 (2026-03-26) dan keyin CV ma'lumoti majburiy lokalizatsiya ro'yxatida emas, lekin production DB O'zbekistonda joylashtirilishi mumkin bo'lishi saqlanadi; Claude'ga uzatish uchun alohida transchegaraviy rozilik.
- **D-008 · AI modeli.** CV tahlili va qayta reytinglash — `claude-sonnet-5-5` (prompt §2).

## Ochiq savollar
- **Q-1 · Embedding provayderi** (o'zbek/rus/ingliz) — 2-bosqichda tanlanadi (`EmbeddingProvider` interfeysi orqali almashtiriladi).
- **Q-2 · Manbalar kam bo'lsa**: hh.uz tokeni kelguncha demo uchun test fixture'lari ishlatiladi (haqiqiy ma'lumot sifatida ko'rsatilmaydi).
