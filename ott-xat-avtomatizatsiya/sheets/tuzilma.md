# Google Sheets тузилмаси — «NQAAE ОТТ хатлари» (битта файл)

Ҳар бир варақнинг **1-қатори — устун номлари** (айнан шундай, лотинча кичик ҳарфлар билан; n8n шу номлар орқали ишлайди). Тайёр сарлавҳалар `sheets/csv/` папкасида — Google Sheets га *File → Import* орқали юкланг.

## ОТТ_реестр — ОТТлар ва масъул шахслар
| Устун | Изоҳ |
|---|---|
| ott_id | ОТТ коди (масалан, OTT001) — Excel шаблондаги «ОТТ коди» билан бир хил |
| ott_nomi | ОТТ тўлиқ номи |
| hudud | Ҳудуд |
| masul_fish | Масъул шахс Ф.И.Ш. |
| lavozim | Лавозими |
| telefon | +998XXXXXXXXX (Telegram рўйхатдан ўтишда солиштирилади) |
| telegram_chat_id | Бот автоматик тўлдиради (WF0) |
| telegram_username | Бот автоматик тўлдиради |
| royxat_sanasi | Бот автоматик тўлдиради |
| kutilayotgan_chat_id | Хизмат устуни (рўйхатдан ўтиш жараёнида) |
| reg_token | Шахсий рўйхат ҳаволаси учун тасодифий код (масалан, `=LOWER(DEC2HEX(RANDBETWEEN(1E9,4E9)))` → қийматга айлантиринг) |
| email_rasmiy | ОТТ расмий почтаси |
| email_masul | Масъулнинг почтаси |
| zaxira_kontakt | Захира шахс: Ф.И.Ш., телефон |
| faol | ҳа / йўқ |

## Хатлар — NQAAE чиқарган хатлар
| Устун | Изоҳ |
|---|---|
| xat_id | Ноёб идентификатор — **хат рақами билан бир хил** бўлгани маъқул (01-15/245) |
| raqam | Чиқиш рақами |
| sana | ДД.ММ.ЙЙЙЙ |
| mavzu | Қисқа мавзу |
| mazmun | Вазифанинг қисқа мазмуни (Telegram хабарига киради) |
| pdf_url | Хат PDF — Google Drive ҳаволаси («Ҳавола орқали кўриш» рухсати билан) |
| shablon_url | Жавоб Excel шаблони ҳаволаси |
| muddat | Ижро муддати ДД.ММ.ЙЙЙЙ |
| qabul_qiluvchilar | `ҳаммаси` ёки `OTT001, OTT005, …` |
| status | **Юборишга тайёр** деб ёзилганда WF1 юборади; кейин «Юборилди» га ўтади |
| yuborilgan_vaqt | Автоматик |

## Ижро_ҳолати — ҳар бир «хат × ОТТ» жуфтлиги (асосий назорат жадвали)
| Устун | Изоҳ |
|---|---|
| kalit | `xat_id|ott_id` — ноёб калит (автоматик) |
| xat_id, ott_id, ott_nomi | |
| token | Тасдиқлаш учун ноёб код |
| holat | Юборилди / Етказилмади / Қабул тасдиқланмади / Қабул қилинди / Ижрода / Жавоб келди / Қайтарилди / Қўлда текширув / Муддати ўтди / Қабул қилинди (якунланди) |
| yuborilgan_vaqt, tg_yetkazildi, email_yetkazildi, xato_matni | WF1 |
| qabul_vaqti, kim_tasdiqladi, tasdiq_kanali, ijro_vaqti | WF2 |
| eslatmalar_soni, oxirgi_eslatma | WF3 |
| javob_vaqti, urinishlar_soni, oxirgi_fayl, kutilayotgan_fayl | WF4 |
| xatolar_soni, qaytarilgan_vaqt, yakun_vaqti | WF5 |
| muddat, zaxira_kontakt | Нусха (ҳисоблаш учун) |
| izoh | Ходим қўлда ёзади |

## Текшириш_натижалари — ҳар бир текширув журнали
`vaqt, xat_id, ott_id, urinish, fayl, qatorlar_soni, xatolar_soni, xatolar, natija`

## Йиғма — текширувдан ўтган маълумотлар
`xat_id, ott_id, qabul_vaqti` + шаблоннинг барча устунлари (`config/shablon_qoidalari.json` даги тартибда).

## Созламалар — `kalit | qiymat`
| kalit | Намуна қиймат | Маъноси |
|---|---|---|
| qabul_eslatma_soat | 4 | Қабул тасдиқланмаса, неча соатдан кейин эслатма |
| qabul_eskalatsiya_soat | 24 | Неча соатдан кейин NQAAE га «қўнғироқ қилиш» рўйхати |
| muddat_eslatma_kunlar | 3,1,0 | Муддатгача қолган кунларда эслатма |
| maks_eslatma | 6 | Битта ОТТга бир хат бўйича энг кўп эслатма |
