# Shaxsga doir ma'lumotlar — huquqiy talablar (qoralama)

> Manba: O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi Qonuni, **02.07.2019 yildagi O'RQ-547**, `https://lex.uz/docs/4396419` — joriy tahrir 2026-11-25 da o'qildi.
> Oxirgi muhim o'zgartirish: **2026-yil 26-martdagi O'RQ-1125** (27¹- va 20-moddalar yangi tahrirda).
> ⚠️ Bu texnik jamoa uchun qisqa xulosa, yuridik xulosa emas. Ishga tushirishdan oldin yurist tekshiruvi kerak.

## 1. Platformaga taalluqli asosiy normalar

| Modda | Mazmuni (qisqa) | IshTop AI'dagi ta'siri |
|---|---|---|
| **15** — Transchegaraviy uzatish | Ma'lumotlarni O'zbekistondan tashqariga uzatish — himoyani bir xil ta'minlaydigan davlatlarga; aks holda, jumladan, **subyektning transchegaraviy uzatishga roziligi** bo'lganda | CV matni Claude API'ga (AQSh) yuboriladi → rozilik matnida **alohida va aniq** ko'rsatiladi |
| **17** — Yo'q qilish | Maqsadga erishilganda, **rozilik qaytarib olinganda**, rozilik muddati o'tganda, sud qarori bilan — yo'q qilish shart | "Barcha ma'lumotlarimni o'chirish" tugmasi; mehmon CV'si 24 soatda o'chadi |
| **20** — Bazalarni ro'yxatdan o'tkazish | 27¹-moddaning 2-qismiga ko'ra O'zbekistonda saqlanishi shart bo'lgan bazalar davlat reestrida ro'yxatdan o'tkaziladi (O'RQ-1125 tahriri) | Bizning baza bu toifaga kirmaydi (pastga qarang); lekin akademiya operator sifatida reestr talablarini yurist bilan tekshirishi kerak |
| **21** — Rozilik | Rozilik — olingani tasdiqlanadigan **har qanday shaklda**; maxsus ma'lumotlar uchun yozma (elektron) rozilik; voyaga yetmaganlar uchun — ota-ona/vasiy | Checkbox + rozilik versiyasi va vaqtini bazada saqlash; 18 yoshgacha bo'lsa ota-ona roziligi oqimi |
| **24** — Avtomatlashtirilgan qarorlar | Subyekt faqat avtomatlashtirilgan ishlov asosida, **yuridik oqibat keltiradigan** qarorga duchor bo'lmaslik huquqiga ega (istisno — yozma rozilik, shartnoma) | Moslik bali — **tavsiya**, ish beruvchi qarori emas. UI'da aniq yoziladi: "Bu AI tavsiyasi, yakuniy qaror sizniki" |
| **27¹** — Saqlashning alohida shartlari (O'RQ-1125) | O'zbekistonda saqlanishi **shart**: biometrik, genetik ma'lumotlar, telekom operatorlari foydalanuvchilari ma'lumotlari. Boshqa ma'lumotlar xorijda saqlanishi mumkin, agar: davlat "bir xil himoya" ro'yxatida bo'lsa (VM belgilaydi) **yoki** standart shartnomaviy shartlar / majburiy korporativ qoidalar **yoki** tasdiqlangan xalqaro standartlarga rioya | CV ma'lumoti majburiy lokalizatsiya ro'yxatida emas. Baribir: production DB'ni O'zbekiston serverida joylashtirish imkoniyati saqlanadi (prompt §9 talabi, xavfni kamaytiradi) |

> Eslatma: prompt §9 da "lokalizatsiya talabini hisobga olish" deyilgan — 2026-yil martdagi o'zgartirishdan keyin talab torayganini hisobga oldim; baribir O'zbekistonda joylashtirish **tavsiya etiladi**.

## 2. Texnik choralar (majburiy)
1. **Rozilik ekrani** CV yuklashdan oldin: (a) ishlov berish maqsadi, (b) AI-provayderga transchegaraviy uzatish, (c) saqlash muddati, (d) o'chirish huquqi. Rozilik versiyasi + vaqt + IP-xesh saqlanadi.
2. **PII tozalash** Claude'ga yuborishdan oldin: pasport seriya/raqami, JShShIR (14 xonali PINFL), aniq uy manzili, telefon, email → `[REDACTED]`. Ism faqat profil uchun lokal saqlanadi.
3. **Shifrlash**: fayllar at-rest (AES-256-GCM, kalit `.env`/KMS'da), havolalar muddatli (signed URL, ≤ 15 daqiqa).
4. **O'chirish**: bir tugma → CV fayllari, profil, embedding, saqlangan vakansiyalar, feedback — hammasi o'chadi; e2e test bilan tasdiqlanadi.
5. **Mehmon rejimi**: 24 soatdan keyin avtomatik o'chirish (BullMQ cron job).
6. **Loglarda PII yo'q** — faqat ID'lar.
7. **Voyaga yetmaganlar** (kasb-hunar o'quvchilari!): yosh so'raladi; 18 dan kichik bo'lsa ota-ona roziligi talab qilinadi.

## 3. Ochiq savollar (yurist uchun)
- Akademiya operator sifatida ma'lumotlar bazasini ro'yxatdan o'tkazishi kerakmi (20-modda yangi tahriri)?
- Anthropic bilan standart shartnomaviy shartlar (27¹-modda) — vakolatli organ tasdiqlagan shakl mavjudmi?
- "Bir xil himoya" davlatlar ro'yxati (VM qarori) — AQSh kiritilganmi?
