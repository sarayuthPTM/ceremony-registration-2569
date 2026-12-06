# ระบบสำรวจรายชื่อครูเข้าร่วมพิธีถวายดอกไม้จันทน์ภาคประชาชน (๑๖ ธันวาคม ๒๕๖๙)

**โรงเรียนกาญจนาภิเษกวิทยาลัย กระบี่**  
วันพุธที่ ๑๖ ธันวาคม ๒๕๖๙ ณ วัดคลองท่อม อำเภอคลองท่อม จังหวัดกระบี่  
สถาปัตยกรรม: **Vercel Edge (GitHub Auto-Deploy) + Tailwind CSS + Google Apps Script JSON API + Google Sheets & Google Drive**

---

## 🔗 ข้อมูลการเชื่อมต่อระบบ (Google Sheet & Apps Script)

* **Google Sheet (ฐานข้อมูล):** https://docs.google.com/spreadsheets/d/1Ttcu4JDc87g-E-gz0FOBZheMf9RT0Ul8KDQs-vilZhA/edit?gid=0#gid=0
* **Google Apps Script Editor:** https://script.google.com/d/1FJLMrn--Zp0C21sbVyMaGEhgPocF5Rr33tf0uJSnWEULHbwCBbSBtekn/edit
* **Script ID:** `1FJLMrn--Zp0C21sbVyMaGEhgPocF5Rr33tf0uJSnWEULHbwCBbSBtekn`
* **Deployment ID:** `AKfycbwP0exRUJhYjS7HUkEgPnB07kyWBBoojtL5pmZK6mpFS7Q0i1nZ8TXNhrgvyGVOEcfx`
* **Web App URL (เชื่อมไว้ใน `index.html` แล้ว):** `https://script.google.com/macros/s/AKfycbwP0exRUJhYjS7HUkEgPnB07kyWBBoojtL5pmZK6mpFS7Q0i1nZ8TXNhrgvyGVOEcfx/exec`

---

## ✅ ขั้นตอนเปิดใช้งานครั้งแรก (ทำครั้งเดียว)

### 1. กดอนุญาตสิทธิ์ Google Apps Script (ครั้งเดียว)
1. เปิดลิงก์ **Google Apps Script Editor** ด้านบน
2. กดรีเฟรชหน้า Apps Script 1 ครั้ง จะเห็นไฟล์ `Code.gs` ที่อัปโหลดไว้แล้ว
3. เลือกฟังก์ชัน **`setupDatabase`** ที่แถบด้านบน แล้วกดปุ่ม **เรียกใช้ (Run)**
4. กด **Review permissions** → เลือกบัญชี Google → **Advanced** → **Go to ...** → **Allow**
5. ระบบจะสร้าง 4 ชีต (`Teachers`, `DressImages`, `Settings`, `AuditLog`) ใน Google Sheet ของคุณ และโฟลเดอร์ Google Drive พร้อมเปิดใช้งาน API ทันที

### 2. นำขึ้น GitHub และ Deploy บน Vercel
โฟลเดอร์นี้ถูก `git init` และ commit ไฟล์ทั้งหมดไว้บน branch `main` เรียบร้อยแล้ว:
1. สร้าง Repository ใหม่บน GitHub (เช่น `ceremony-registration-2569` ภายใต้บัญชี `sarayuthPTM`)
2. รันคำสั่งเชื่อม Remote และ Push ขึ้น GitHub:
   ```bash
   git remote add origin https://github.com/sarayuthPTM/ceremony-registration-2569.git
   git push -u origin main
   ```
3. เข้า [Vercel](https://vercel.com) → **Add New Project** → เลือก Import Repository `ceremony-registration-2569` → กด **Deploy**

---

## 🛠️ คำสั่งอัปเดต Backend บน Google Apps Script (หากมีการแก้ `Code.gs`)

```bash
clasp push --force
clasp deploy -i AKfycbwP0exRUJhYjS7HUkEgPnB07kyWBBoojtL5pmZK6mpFS7Q0i1nZ8TXNhrgvyGVOEcfx -d "อัปเดตระบบ"
```

## 🔐 ข้อมูลผู้ดูแลระบบ (Admin)
- **รหัส PIN แอดมินเริ่มต้น:** `123456` (เปลี่ยนได้ในหน้า **ระบบแอดมิน → เปลี่ยน PIN**)
- **สิทธิ์ยกเลิก:** ครูแก้ไขเปลี่ยนช่วงเวลาได้เองที่หน้าแรก แต่การยกเลิกการลงทะเบียนทำได้เฉพาะแอดมินเท่านั้น
