# ระบบสำรวจรายชื่อครูเข้าร่วมพิธีถวายดอกไม้จันทน์ภาคประชาชน (๑๖ ธันวาคม ๒๕๖๙)

**โรงเรียนกาญจนาภิเษกวิทยาลัย กระบี่**  
วันพุธที่ ๑๖ ธันวาคม ๒๕๖๙ ณ วัดคลองท่อม อำเภอคลองท่อม จังหวัดกระบี่  
สถาปัตยกรรม: **Vercel Edge (GitHub Auto-Deploy) + Tailwind CSS + Google Apps Script JSON API + Google Sheets & Google Drive**

---

## 🔗 ข้อมูลการเชื่อมต่อระบบ (Google Sheet & Apps Script)

* **Google Sheet (ฐานข้อมูล):** https://drive.google.com/open?id=1CIZpyDyHrl9eruIJgjLAlhO17pCxt4h5PljCXzrWKPI
* **Google Apps Script Editor:** https://script.google.com/d/1iIsZnqGe7TCRd7ladnMM0Y2rh6edEIEAnVewxQH2ZWa7GrK-YYq02Ad-/edit
* **Script ID:** `1iIsZnqGe7TCRd7ladnMM0Y2rh6edEIEAnVewxQH2ZWa7GrK-YYq02Ad-`
* **Deployment ID:** `AKfycbw96TfzQdX2jyPr-MWqcqTwJfwrlOnOQFdxsI9WoV5x0ar-CI5Efwe_TECoSgfAvEYv`
* **Web App URL (เชื่อมไว้ใน `index.html` แล้ว):** `https://script.google.com/macros/s/AKfycbw96TfzQdX2jyPr-MWqcqTwJfwrlOnOQFdxsI9WoV5x0ar-CI5Efwe_TECoSgfAvEYv/exec`

---

## ✅ ขั้นตอนเปิดใช้งานครั้งแรก (ทำครั้งเดียว)

### 1. กดอนุญาตสิทธิ์ Google Apps Script (ครั้งเดียว)
ระบบได้สร้าง Google Sheet, อัปโหลด `Code.gs` และ Deploy Web App URL เชื่อมเข้า `index.html` ไว้เรียบร้อยแล้ว เหลือกดยืนยันสิทธิ์เจ้าของบัญชี Google เพียง 1 ครั้ง:
1. เปิดลิงก์ **Google Apps Script Editor** ด้านบน
2. เลือกฟังก์ชัน **`setupDatabase`** ที่แถบด้านบน แล้วกดปุ่ม **เรียกใช้ (Run)**
3. กด **Review permissions** → เลือกบัญชี Google → **Advanced** → **Go to ...** → **Allow**
4. ระบบจะสร้าง 4 ชีต (`Teachers`, `DressImages`, `Settings`, `AuditLog`) และโฟลเดอร์ Google Drive พร้อมเปิดให้หน้าเว็บเชื่อมต่อได้ทันที

*(หากต้องการอัปเดต Deploy ใหม่จากใน Editor: กด Deploy → Manage deployments → รูปดินสอ → Version: New version → Deploy)*

### 2. นำขึ้น GitHub และ Deploy บน Vercel
โฟลเดอร์นี้ถูก `git init` และ commit ไฟล์ทั้งหมดไว้บน branch `main` เรียบร้อยแล้ว:
1. สร้าง Repository ใหม่บน GitHub (เช่น `ceremony-registration-2569` ภายใต้บัญชี `sarayuthPTM`)
2. รันคำสั่งเชื่อม Remote และ Push ขึ้น GitHub:
   ```bash
   git remote add origin https://github.com/sarayuthPTM/ceremony-registration-2569.git
   git push -u origin main
   ```
3. เข้า [Vercel](https://vercel.com) → **Add New Project** → เลือก Import Repository `ceremony-registration-2569` → กด **Deploy** (ไม่ต้องตั้งค่า Build Command เพราะ `vercel.json` ตั้งค่าไว้ให้เรียบร้อยแล้ว)

---

## 📁 โครงสร้างไฟล์
- `index.html` — หน้าเว็บแอปหลัก (Mobile-First + PWA เชื่อมกับ `GAS_API_URL` แล้ว)
- `Code.gs` — Google Apps Script Backend (`doGet`/`doPost` + Google Sheets + Google Drive)
- `appsscript.json` — GAS Manifest (`ANYONE_ANONYMOUS` + Sheets & Drive Scopes)
- `.clasp.json` / `.claspignore` — คอนฟิก Clasp สำหรับอัปเดต `Code.gs`
- `vercel.json` — Static Hosting, UTF-8 Headers และ SPA Rewrite
- `manifest.json`, `icon.svg`, `sw.js` — ไฟล์รองรับ PWA

## 🔐 ข้อมูลผู้ดูแลระบบ (Admin)
- **รหัส PIN แอดมินเริ่มต้น:** `123456` (เปลี่ยนได้ในหน้า **ระบบแอดมิน → เปลี่ยน PIN**)
- **สิทธิ์ยกเลิก:** ครูแก้ไขเปลี่ยนช่วงเวลาได้เองที่หน้าแรก แต่การยกเลิกการลงทะเบียนทำได้เฉพาะแอดมินเท่านั้น
