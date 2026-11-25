# Dizayn tokenlari — nqaae.uz uslubidan ilhomlangan

> Manba: `https://nqaae.uz/` (HTML 2026-11-25), `assets/public/css/main.min.css?v=1795619740` (547 KB), `custom.css`, `fonts/fonts/stylesheet.css`. Skrinshotlar: 1440×900 va 360×780 (Playwright).
> **Holat: TASDIQLANGAN** — barcha HEX kodlar CSS'dan olingan (chastota = `main.min.css` dagi uchrash soni).
> nqaae.uz logotipi, nomi, gerbi va "alex" shrift fayli **ko'chirilmaydi** — faqat rang, shakl va tuzilma.

## 1. Ranglar

### CSS o'zgaruvchilari (`main.min.css` → `:root`)
| Token | Qiymat |
|---|---|
| `--primary` | `linear-gradient(270deg, #19AE8B 0%, #23939F 50%, #3E7BB6 100%)` |
| `--secondary` | `#317174` |
| `--terteriary` (urg'u) | `#D3BF64` |
| `--focus-ring-color` | `#23939F` |
| `--black-1 … --black-10` | `rgb(4,5,5)`, `#242D3A`, `#475262`, `#778191`, `#969FAD`, `#BECADD`, `#DFE4ED`, `#EAEEF5`, `#EFF3F9`, `#FBFEFE` |

### Eng ko'p ishlatilgan HEX'lar
| Rang | Soni | Qayerda / roli |
|---|---|---|
| `#3E7BB6` | 286 | Ko'k — asosiy brend rangi (gradient oxiri, raqamlar fon) |
| `#19AE8B` | 135 | Zumrad yashil — gradient boshi |
| `#23939F` | 123 | Firuza — gradient o'rtasi, fokus halqasi |
| `#3C878C` | 99 | To'q firuza — h3 sarlavhalar, "Batafsil" havolalar |
| `#010B1B` | 88 | Asosiy matn rangi (`.count`, h3) |
| `#697D9F` | 63 | Ikkinchi darajali matn |
| `#D5EBFF` | 58 | Och ko'k yuzalar |
| `#0A1F44` | 14 | **Header va footer foni** (`.header{background:#0a1f44}`, `.footer{background-color:#0a1f44}`) |
| `#061422` | 18 | h2 rangi |
| `#25575A` | 10 | `.button` foni (ikkinchi darajali tugma) |
| `#F4F5F5` | 8 | **Body foni** (`body{background-color:#f4f5f5}`) |
| `#F5F7FA` | 12 | Kartochka/yuza foni |

## 2. Tipografiya
- Shrift: `font-family: alex, sans-serif` (`@font-face alex.ttf`, weight 100–900 — o'zgaruvchan). Shuningdek `Inter, sans-serif` ishlatilgan.
  → **Bizda:** `Inter` (Google Fonts, ochiq litsenziya, lotin + kirill). "alex" ko'chirilmaydi (litsenziyasi noma'lum).
- Masshtab: `--size-text-16 … --size-text-100` (px); ≤ planshetda kichraytiriladi (min 15px).
- `h2 { color:#061422; font-size:32px; font-weight:700; line-height:1.4 }`
- `h3 { color:#010b1b; font-size:20px; font-weight:500; line-height:1.2 }`
- `.count { font-size:28px; font-weight:600; line-height:1.3 }` (statistika raqamlari)
- Tugma matni: 17–18px, weight 500.

## 3. Shakl: radius, soya, bo'shliq
| Token | Qiymat | Soni |
|---|---|---|
| radius `md` | `12px` | 224 (asosiy — kartochkalar) |
| radius `sm` | `8px` | 92 |
| radius `lg` | `16px` | 61 (tugmalar, header paneli) |
| radius `full` | `999px` / `50%` | pill / ikonkalar |
| soya `card` | `0 5px 40px 0 rgba(37,87,90,.08)` | 40 |
| soya `raised` | `0 8px 9.4px 0 rgba(0,0,0,.10)` | 22 |
| soya `brand` | `0 11.7px 46.81px 0 rgba(44,132,196,.2)` | 4 |
| bo'shliqlar | `--space-12/16/20/24/32/40/60` px | |
| konteyner | `--width-container: 1680px` | |
| header balandligi | `150px` (desktop), `132px` (kichik) | |

**Glassmorphism** (header paneli, til tugmasi): `background: rgba(255,255,255,.10); border: 1px solid rgba(255,255,255,.15); backdrop-filter: blur(30px); border-radius: 16px`.

## 4. Tuzilma (skrinshot va HTML class'lardan)
- **Header** (`#0A1F44`, hero ustida shaffof): logotip chapda; yuqori qatorda email/telefon/call-markaz; o'ngda ko'zi ojizlar rejimi (👁 `bvi.js`), ovozli o'qish (🔊 `gspeech`), ijtimoiy tarmoqlar; ostida til tanlash (bayroq + "O'zbekcha" ▾) va burger-menyu — glass panel.
- **Hero**: to'q fon-rasm, markazda kichik ustki sarlavha, katta sarlavha (gradient matn + oq), tavsif, **ikki tugma**: asosiy (gradient `--primary`, "Batafsil ›") va ikkilamchi (to'q, gradient chegara, "Bog'lanish ›"). Ostida 5 ta glass-kartochka (ikonka + nom + "Batafsil ›").
- Chap tomonda "Bizning platformalar" — kichik glass-kartochkalar ro'yxati.
- **Hamkorlar logotiplari** karuseli (`partners-carousel`).
- **Statistika** (`count-stats__wrapper`: flex, wrap, gap 16px, markazda).
- **Viloyatlar xaritasi** (`map`, 14 hudud SVG `<title>`: Andijon … Xorazm, Qoraqalpog'iston R.).
- Yangiliklar, Footer (`#0A1F44`, padding-top 60px).
- Mobil (360px): header ixchamlashadi (logotip + ijtimoiy + til + burger), tugmalar yonma-yon, kartochkalar gorizontal karusel.

## 5. IshTop AI uchun tokenlar (2-bosqichda ishlatiladi)

```css
/* apps/web/app/globals.css — shadcn o'zgaruvchilari (HSL) */
:root {
  --background: 180 5% 96%;        /* #F4F5F5 */
  --foreground: 217 93% 5%;        /* #010B1B */
  --card: 0 0% 100%;
  --card-foreground: 217 93% 5%;
  --primary: 210 49% 48%;          /* #3E7BB6 */
  --primary-foreground: 0 0% 100%;
  --secondary: 183 41% 32%;        /* #317174 */
  --secondary-foreground: 0 0% 100%;
  --accent: 49 56% 61%;            /* #D3BF64 */
  --accent-foreground: 217 93% 5%;
  --muted: 216 33% 97%;            /* #F5F7FA */
  --muted-foreground: 218 22% 52%; /* #697D9F — kontrast tekshiriladi */
  --border: 219 28% 90%;           /* #DFE4ED */
  --ring: 186 64% 38%;             /* #23939F */
  --radius: 0.75rem;               /* 12px */
  --brand-navy: 218 74% 15%;       /* #0A1F44 header/footer */
  --brand-gradient: linear-gradient(270deg,#19AE8B 0%,#23939F 50%,#3E7BB6 100%);
  /* moslik darajalari */
  --fit-high: 166 75% 39%;         /* #19AE8B "Juda mos" */
  --fit-mid: 210 49% 48%;          /* #3E7BB6 "Mos" */
  --fit-low: 49 56% 61%;           /* #D3BF64 "Qisman mos" */
}
.dark {
  --background: 218 74% 8%;
  --foreground: 216 33% 97%;
  --card: 218 74% 12%;
  --muted: 218 40% 18%;
  --muted-foreground: 218 25% 70%;
  --border: 218 30% 24%;
}
```

```ts
// tailwind.config.ts (parcha)
theme: { extend: {
  fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
  borderRadius: { sm: '8px', md: '12px', lg: '16px' },
  boxShadow: {
    card: '0 5px 40px 0 rgba(37,87,90,.08)',
    raised: '0 8px 9.4px 0 rgba(0,0,0,.10)',
    brand: '0 11.7px 46.81px 0 rgba(44,132,196,.2)',
  },
  backgroundImage: { brand: 'linear-gradient(270deg,#19AE8B 0%,#23939F 50%,#3E7BB6 100%)' },
}}
```

## 6. Accessibility eslatmalari (WCAG 2.1 AA)
- Gradient tugmada oq matn: `#19AE8B` fonida kontrast **2.81:1**, `#23939F` — 3.65:1 — **AA'dan o'tmaydi**. Yechim: tugma matnini 18px bold (katta matn, 3:1 yetarli) yoki gradientni to'qroq (`#13866B` 4.52:1 → `#3E7BB6`) qilish. 2-bosqichda o'lchab tanlanadi.
- `#697D9F` oq fonda 4.17:1, `#F4F5F5` fonda 3.82:1 — kichik matn uchun **AA'dan o'tmaydi**; `--muted-foreground` → `#5A6C8C` (5.31:1).
- `#3E7BB6` (asosiy) oq fonda 4.46:1 — 4.5 dan sal past: oddiy matnli havolalar uchun to'qroq ton (`#356A9D`), tugma fonida 18px+ matn bilan ishlatiladi.
- `#010B1B` / `#F4F5F5` — 18.05:1 ✅; `#D3BF64` fonda `#010B1B` matn — 10.71:1 ✅.
- Kontrastlar WCAG formulasi bo'yicha hisoblangan (2026-11-25).
- nqaae.uz'dagi kabi: ko'zi ojizlar rejimi (shrift kattalashtirish, yuqori kontrast) va ovozli o'qish (Web Speech API, ochiq yechim).
