# ReactJS_HR_System_NYFF

Foydalanuvchi bilan o'zbek tilida (lotin) gaplashiladi.

Bu — HR tizimining **NYFF versiyasi** ("NYFF HR") UI qismi. Backend: `../NestJS_HR_System_NYFF`, desktop:
`../ElectronJS_HR_System_NYFF`. Asli — `../ReactJS_HR_System` (2026-11-04 da nusxa, git tarixisiz; unga tegilmaydi,
tuzatishlar kerak bo'lsa qo'lda ko'chiriladi). Asldan farqi: Sozlamalar → "NYFF" kartasi
(`src/pages/settings/NyffSettings.tsx`, `nyffApi`), nom "NYFF HR".

Reja va qarorlar: @../NestJS_HR_System_NYFF/PLAN.md
API kontrakti (UI faqat shunga qarab quriladi): @../NestJS_HR_System_NYFF/API.md

- Dizayn tizimi `ReactJS_Erp_System` dan ko'chirilgan: ranglar faqat `src/index.css` dagi tokenlar orqali, komponentlar `src/ui/`.
- Matnlar `t("O'zbekcha matn")` orqali; rus tarjimasi `src/i18n/ru.ts`. Tekshirish: `node scripts/i18n-check.mjs`.
- `npm run dev` (5174, `/api` → 3001), `npm run build` (dist/ ni backend beradi).
