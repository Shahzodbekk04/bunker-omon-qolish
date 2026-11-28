# BUNKER: Omon Qolish

Post-apokaliptik o'zbekcha onlayn stol o'yini (**Windows PC** va **Android / iOS** telefonlari uchun **PWA + Real-vaqt Multiplayer + Aqlli AI Botlar**).

## Asosiy imkoniyatlar
- **Kross-platforma PWA:** Kompyuterda 3 ustunli keng bunker terminali, telefonda esa bir qo'l bilan boshqariladigan 4 tabli (`Stol | Kartalarim | Tahdid | Chat`) interfeys. Brauzerdan mustaqil ilova sifatida o'rnatish (`manifest.json` + `sw.js`).
- **3 ta o'yin rejimi:**
  1. **Do'stlar bilan (Online Multiplayer):** 6 belgili xona kodi, tezkor taklif havolasi (`?room=XXXXXX`), auto-reconnect, jonli chat, stiker reaksiyalari va Telegram/Discord uchun **Ovozli aloqa rejimi**.
  2. **Botlar bilan (Yakka o'yin):** 4–12 o'yinchi, 3 ta qiyinlik darajasi (`Oson / O'rta / Qiyin`).
  3. **Aralash rejim (Do'stlar + AI Botlar):** Xonadagi bo'sh o'rinlarni aqlli AI botlar bilan to'ldirish.
- **5 ta AI Bot xarakteri:** *Mantiqiy strateg, Ayyor manipulyator, Hazilkash optimist, Shubhakor tanqidchi, Hissiyotli himoyachi*. Lokal qoidaga asoslangan kuchli AI dvigateli API kalitsiz ham ishlaydi; ixtiyoriy ravishda `GEMINI_API_KEY` ulash mumkin.
- **Anti-Cheat arxitektura:** Yopiq kartalar faqat serverda saqlanadi va ochilmaguncha boshqa o'yinchilar mijoziga yuborilmaydi.
- **230+ ta o'zbekcha kartalar bazasi:** 10 ta Ofat, 20 ta Bunker buyumi, 20 ta Tahdid, 42 ta Kasb, 24 ta Biologiya, 30 ta Sog'liq, 30 ta Xobbi, 30 ta Bagaj, 30 ta Shaxsiy fakt va 16 ta haqiqiy ishlaydigan Maxsus sharoit kartalari.
- **Web Audio API ovoz effektlari:** Sirena, karta aylantirish, taymer ogohlantirishi, ovoz berish signali, maxsus karta effekti va ovozni o'chirish tugmasi.

---

## Loyiha tuzilishi

```text
bunker-omon-qolish/
├── shared/     # Umumiy TypeScript tiplar va o'zbekcha konstantalar
├── server/     # Node.js + Express + Socket.io + State Machine + AI Botlar + JSON kartalar bazasi
└── client/     # React + Vite + Tailwind CSS + Framer Motion + PWA
```

---

## Ishga tushirish (Windows va Serverda)

Talablar: **Node.js 20+** (Node 22/24 tavsiya etiladi) va **npm**.

### 1. Bog'liqliklarni o'rnatish
```bash
npm install
```

### 2. Ishlab chiqish rejimida ishga tushirish (Dev Mode)
Server (`http://localhost:3001`) va Vite frontend (`http://localhost:5173`) ni bir buyruq bilan ishga tushiradi:
```bash
npm run dev
```
Brauzerda oching: `http://localhost:5173` (telefon bilan bir Wi-Fi tarmoqda test qilish uchun Vite ko'rsatgan lokal IP manzilidan foydalaning).

### 3. Production Build va Ishga tushirish
Barcha modullarni (`shared`, `server`, `client`) kompilatsiya qiladi va bitta Express serverda (`http://localhost:3001`) ishga tushiradi:
```bash
npm run build
npm start
```

### 4. Testlarni ishga tushirish
```bash
npm test
```

### Ixtiyoriy: Gemini API orqali AI Bot nutqlarini kuchaytirish
Agar botlarning gaplari LLM tomonidan yanada xilma-xil bo'lishini istasangiz, ishga tushirishdan oldin muhit o'zgaruvchisini bering (ulanmasa avtomatik lokal aqlli AI dvigateli ishlaydi):

**Windows PowerShell:**
```powershell
$env:GEMINI_API_KEY="SIZNING_API_KALITINGIZ"
npm run dev
```
Keyin Lobby sozlamalarida **"Gemini AI nutqlari"** belgisini yoqing.
