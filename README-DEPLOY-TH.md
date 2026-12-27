# Valuation Studio 3.0 — เริ่มต้นใช้งาน

## สิ่งที่มีในแพ็กเกจ
- Search autocomplete (พิมพ์อย่างน้อย 2 ตัวอักษร) ผ่าน Cloudflare Pages Functions
- Quote และ valuation multiples จาก Yahoo Finance endpoint
- Financial snapshot / FCF-based DCF แบบ 2-stage (prototype)
- Bear / Base / Bull sensitivity แบบง่าย, Margin of Safety
- Watchlist บน Cloudflare D1 โดยแยกผู้ใช้ผ่าน Cloudflare Access
- Research notes เก็บใน localStorage ของอุปกรณ์

## ข้อจำกัดสำคัญก่อนใช้งานจริง
นี่คือ **3.0 foundation / beta scaffold ไม่ใช่ระบบ production-ready**. Yahoo Finance endpoints ที่ใช้เป็น unofficial endpoints ไม่มี SLA และอาจเปลี่ยน schema, จำกัดคำขอ หรือไม่คืนข้อมูลบางตลาด/หลักทรัพย์ได้. Financials อาจไม่ครบหรือเป็นงบคนละรอบ. ห้ามถือค่าที่ดึงได้เป็นข้อมูลยืนยันโดยไม่เทียบกับเอกสารบริษัท.
- DCF ใช้ FCF/share ล่าสุดและสมมติฐานคงที่เพื่อการศึกษา ไม่ได้ทำ normalization, debt-to-equity bridge, SBC/dilution forecast หรือ segment model.
- Reverse DCF ยังเป็น placeholder โดยตั้งใจ ไม่แสดงตัวเลขที่ไม่ได้คำนวณจริง.
- ยังไม่มี valuation multiples peer set, historical 5–10Y normalized data, user auth แบบ custom, audit log, automated tests หรือ provider fallback.
- ต้องทดสอบ endpoint กับ ticker และตลาดที่ต้องใช้จริงก่อนเผยแพร่.

## Deploy บน Cloudflare Pages
1. แตก ZIP แล้วอัปโหลดไฟล์ทั้งหมดเข้า GitHub repository ใหม่.
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. เลือก repository; Framework preset = None; Build command เว้นว่าง; Build output directory = `/` (root).
4. สร้าง D1 database ชื่อ `valuation-studio`; รัน `schema.sql` ใน D1 Console.
5. Pages project → Settings → Functions → D1 database bindings: binding name ต้องเป็น `DB`.
6. เปิด Cloudflare Access สำหรับ **ทั้ง hostname ของแอป** (ไม่ใช่เฉพาะหน้าเว็บ) เพื่อป้องกัน `/api/watchlist` และให้ Access inject `Cf-Access-Authenticated-User-Email`.
7. Deploy ใหม่ แล้วทดสอบ search, quote, fundamentals และ watchlist.
8. ตรวจ Network/Pages Function logs; อย่าเปิด endpoint Watchlist สู่สาธารณะโดยไม่มี Access.

## โครงสร้าง
- `index.html`, `styles.css`, `app.js` — frontend
- `functions/api/*.js` — Pages Functions API
- `schema.sql` — D1 schema

## แผนก่อน Production
1. เลือก data vendor ที่มีสิทธิ์ใช้งานและ SLA; เก็บ API key เป็น Cloudflare secret.
2. ทำ provider adapter + cache + rate limit + fallback + data timestamp/source lineage.
3. เก็บ financial statements รายปี/ไตรมาส 5–10 ปีและ reconcile units/currency/share counts.
4. ทำ DCF enterprise value → equity value, net debt, diluted shares, SBC, scenario/Monte Carlo.
5. เพิ่ม reverse DCF solver ที่ทดสอบแล้ว, peer multiples และ industry-specific model.
6. เพิ่ม automated tests สำหรับสูตร/edge cases, security review, error monitoring และ privacy controls.

## หมายเหตุ
เครื่องมือนี้เพื่อการศึกษาและวิจัยเท่านั้น ไม่ใช่คำแนะนำการลงทุน. ตรวจสอบข้อมูลจาก annual report, 10-K/10-Q, investor relations และเอกสารตลาดหลักทรัพย์ก่อนใช้ทุกครั้ง.