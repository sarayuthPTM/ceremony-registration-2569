/**
 * ============================================================================
 * ระบบสำรวจรายชื่อครูเข้าร่วมพิธีถวายดอกไม้จันทน์ภาคประชาชน (๑๖ ธันวาคม ๒๕๖๙)
 * โรงเรียนกาญจนาภิเษกวิทยาลัย กระบี่
 * Backend API: Google Apps Script + Google Sheets + Google Drive
 * ============================================================================
 * วิธีติดตั้ง:
 * 1. สร้าง Google Sheets ใหม่ -> เมนู ส่วนขยาย (Extensions) -> Apps Script
 * 2. วางโค้ดนี้ลงในไฟล์ Code.gs แล้วกดบันทึก
 * 3. เลือกฟังก์ชัน setupDatabase แล้วกด "เรียกใช้" (Run) เพื่อสร้างชีตและอนุญาตสิทธิ์
 * 4. กด "ทำให้ใช้งานได้" (Deploy) -> "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 *    - ประเภท: เว็บแอป (Web app)
 *    - ดำเนินการในฐานะ: ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 * 5. คัดลอก Web App URL ไปวางในตัวแปร GAS_API_URL ในไฟล์ index.html
 * ============================================================================
 */

const SPREADSHEET_ID = '1Ttcu4JDc87g-E-gz0FOBZheMf9RT0Ul8KDQs-vilZhA';
const SHEET_TEACHERS = 'Teachers';
const SHEET_DRESS_IMAGES = 'DressImages';
const SHEET_SETTINGS = 'Settings';
const SHEET_AUDIT_LOG = 'AuditLog';

const DEFAULT_ADMIN_PIN = '123456';
const DRIVE_FOLDER_NAME = 'รูปตัวอย่างชุด_พิธีถวายดอกไม้จันทน์_16ธค2569';
const CACHE_KEY_ALL = 'kjv_ceremony_all_data_v1';
const CACHE_TTL_SECONDS = 60;

const DEFAULT_SAMPLE_TEACHERS = [
  ['t1', 'นายเกียรติมงคล พูดเพราะ', 'ผู้อำนวยการสถานศึกษา', 1, 'ตัวอย่างเริ่มต้น'],
  ['t2', 'นางคนึงนิตย์ แฉล้มรักษ์', 'รองผู้อำนวยการสถานศึกษา', '', ''],
  ['t3', 'ว่าที่ ร.ต. ศรายุทธ พงศ์ทองเมือง', 'รองผู้อำนวยการสถานศึกษา', '', ''],
  ['t4', 'นางสาวสุธิดา ธนบัตร', 'รองผู้อำนวยการสถานศึกษา', '', ''],
  ['t5', 'นายวัชระ เปียกบุตร', 'รองผู้อำนวยการสถานศึกษา', '', ''],
  ['t6', 'นางณัฐปภัสร์ จันท์เสถียร', 'ครู/แนะแนว', '', ''],
];

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

// ============================================================================
// 1. DATABASE INITIALIZATION (เรียกใช้ครั้งแรกหลังวางโค้ด)
// ============================================================================
function setupDatabase() {
  const ss = getSpreadsheet_();
  ensureDatabaseStructure_(ss);
  getOrCreateDressFolder_(ss);
  invalidateCache_();
  Logger.log('สร้างฐานข้อมูล Google Sheets และโฟลเดอร์ Google Drive เรียบร้อยแล้ว');
  return { ok: true, message: 'Setup completed successfully' };
}

function ensureDatabaseStructure_(ss) {
  // 1) Teachers Sheet
  let tSheet = ss.getSheetByName(SHEET_TEACHERS);
  if (!tSheet) {
    tSheet = ss.insertSheet(SHEET_TEACHERS);
    tSheet.appendRow(['id', 'name', 'dept', 'periodId', 'updatedAt']);
    formatHeaderRow_(tSheet, 5);
    tSheet.getRange(2, 1, DEFAULT_SAMPLE_TEACHERS.length, 5).setValues(DEFAULT_SAMPLE_TEACHERS);
    tSheet.setColumnWidths(1, 5, 160);
    tSheet.setColumnWidth(2, 240);
    tSheet.setColumnWidth(3, 220);
  } else if (tSheet.getLastRow() === 0) {
    tSheet.appendRow(['id', 'name', 'dept', 'periodId', 'updatedAt']);
    formatHeaderRow_(tSheet, 5);
  }

  // 2) DressImages Sheet
  let dSheet = ss.getSheetByName(SHEET_DRESS_IMAGES);
  if (!dSheet) {
    dSheet = ss.insertSheet(SHEET_DRESS_IMAGES);
    dSheet.appendRow(['id', 'periodId', 'caption', 'driveFileId', 'imageUrl', 'createdAt']);
    formatHeaderRow_(dSheet, 6);
    dSheet.setColumnWidths(1, 6, 180);
  } else if (dSheet.getLastRow() === 0) {
    dSheet.appendRow(['id', 'periodId', 'caption', 'driveFileId', 'imageUrl', 'createdAt']);
    formatHeaderRow_(dSheet, 6);
  }

  // 3) Settings Sheet
  let sSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!sSheet) {
    sSheet = ss.insertSheet(SHEET_SETTINGS);
    sSheet.appendRow(['key', 'value']);
    formatHeaderRow_(sSheet, 2);
    sSheet.getRange(2, 1, 1, 2).setNumberFormat('@').setValues([['adminPin', DEFAULT_ADMIN_PIN]]);
    sSheet.setColumnWidth(1, 180);
    sSheet.setColumnWidth(2, 320);
  } else if (sSheet.getLastRow() === 0) {
    sSheet.appendRow(['key', 'value']);
    formatHeaderRow_(sSheet, 2);
    sSheet.getRange(2, 1, 1, 2).setNumberFormat('@').setValues([['adminPin', DEFAULT_ADMIN_PIN]]);
  }

  // 4) AuditLog Sheet
  let aSheet = ss.getSheetByName(SHEET_AUDIT_LOG);
  if (!aSheet) {
    aSheet = ss.insertSheet(SHEET_AUDIT_LOG);
    aSheet.appendRow(['timestamp', 'action', 'actor', 'detail']);
    formatHeaderRow_(aSheet, 4);
    aSheet.setColumnWidth(1, 170);
    aSheet.setColumnWidth(2, 160);
    aSheet.setColumnWidth(3, 180);
    aSheet.setColumnWidth(4, 360);
  } else if (aSheet.getLastRow() === 0) {
    aSheet.appendRow(['timestamp', 'action', 'actor', 'detail']);
    formatHeaderRow_(aSheet, 4);
  }
}

function formatHeaderRow_(sheet, numCols) {
  const headerRange = sheet.getRange(1, 1, 1, numCols);
  headerRange
    .setFontWeight('bold')
    .setBackground('#171411')
    .setFontColor('#e7d6b1');
  sheet.setFrozenRows(1);
}

// ============================================================================
// 2. HTTP ENTRY POINTS (CORS-SAFE JSON API)
// ============================================================================
function ensureSheetsFast_(ss) {
  if (!ss.getSheetByName(SHEET_TEACHERS)) {
    ensureDatabaseStructure_(ss);
  }
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action).trim() : 'getAll';

    if (action === 'health') {
      const ss = getSpreadsheet_();
      ensureSheetsFast_(ss);
      const tSheet = ss.getSheetByName(SHEET_TEACHERS);
      const count = Math.max(0, tSheet.getLastRow() - 1);
      return jsonResponse_({
        ok: true,
        status: 'online',
        teacherCount: count,
        serverTime: getThaiTimestamp_(),
      });
    }

    if (action === 'getAll') {
      const noCache = e && e.parameter && String(e.parameter.nocache) === '1';
      return jsonResponse_(getAllData_(noCache));
    }

    return jsonResponse_({ ok: false, error: 'ไม่รู้จัก action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'เกิดข้อผิดพลาดฝั่งเซิร์ฟเวอร์: ' + err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'ไม่พบข้อมูลที่ส่งมา (Empty request body)' });
    }

    let payload;
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      return jsonResponse_({ ok: false, error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' });
    }

    const action = String(payload.action || '').trim();
    if (!action) {
      return jsonResponse_({ ok: false, error: 'ไม่ได้ระบุ action' });
    }

    // Actions that only verify PIN don't need write lock
    if (action === 'verifyPin') {
      const ss = getSpreadsheet_();
      ensureSheetsFast_(ss);
      const isValid = verifyAdminPin_(ss, payload.pin);
      if (!isValid) {
        return jsonResponse_({ ok: false, error: 'รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' });
      }
      return jsonResponse_({ ok: true, message: 'ยืนยันรหัส PIN สำเร็จ' });
    }

    // Acquire ScriptLock (up to 30s queue) so concurrent teacher submissions never collide
    lock.waitLock(30000);
    hasLock = true;

    const ss = getSpreadsheet_();
    ensureSheetsFast_(ss);

    // Public action: Teacher Registration / Period Update
    if (action === 'register') {
      return jsonResponse_(handleRegister_(ss, payload));
    }

    // All actions below require valid Admin PIN
    if (!verifyAdminPin_(ss, payload.pin)) {
      return jsonResponse_({ ok: false, error: 'สิทธิ์ไม่ถูกต้อง (รหัส PIN แอดมินไม่ถูกต้องหรือหมดอายุ)' });
    }

    switch (action) {
      case 'changePin':
        return jsonResponse_(handleChangePin_(ss, payload));
      case 'cancelRegistration':
        return jsonResponse_(handleCancelRegistration_(ss, payload));
      case 'addTeacher':
        return jsonResponse_(handleAddTeacher_(ss, payload));
      case 'deleteTeacher':
        return jsonResponse_(handleDeleteTeacher_(ss, payload));
      case 'importTeachers':
        return jsonResponse_(handleImportTeachers_(ss, payload));
      case 'resetRegistrations':
        return jsonResponse_(handleResetRegistrations_(ss));
      case 'uploadDressImages':
        return jsonResponse_(handleUploadDressImages_(ss, payload));
      case 'deleteDressImage':
        return jsonResponse_(handleDeleteDressImage_(ss, payload));
      case 'copyDressImages':
        return jsonResponse_(handleCopyDressImages_(ss, payload));
      default:
        return jsonResponse_({ ok: false, error: 'ไม่รู้จัก action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'ไม่สามารถบันทึกข้อมูลได้: ' + err.message });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// 3. DATA READERS & CACHE
// ============================================================================
function getAllData_(bypassCache) {
  const cache = CacheService.getScriptCache();
  if (!bypassCache) {
    try {
      const cached = cache.get(CACHE_KEY_ALL);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (err) {
      // Ignore cache read error
    }
  }

  const ss = getSpreadsheet_();
  ensureSheetsFast_(ss);

  const teachers = readTeachers_(ss);
  const dressImages = readDressImages_(ss);

  const payload = {
    ok: true,
    teachers: teachers,
    dressImages: dressImages,
    serverTime: getThaiTimestamp_(),
  };

  putAllDataCache_(payload);
  return payload;
}

function putAllDataCache_(payload) {
  try {
    const serialized = JSON.stringify(payload);
    if (serialized.length < 95000) {
      CacheService.getScriptCache().put(CACHE_KEY_ALL, serialized, CACHE_TTL_SECONDS);
    }
  } catch (err) {
    // Ignore cache write error
  }
}

function updateCachedTeachers_(updatedTeachers, serverTime) {
  try {
    const cache = CacheService.getScriptCache();
    const cached = cache.get(CACHE_KEY_ALL);
    if (cached) {
      const parsed = JSON.parse(cached);
      parsed.teachers = updatedTeachers;
      parsed.serverTime = serverTime;
      putAllDataCache_(parsed);
      return;
    }
  } catch (err) {
    // Fallback to invalidation below
  }
  invalidateCache_();
}

function invalidateCache_() {
  try {
    CacheService.getScriptCache().remove(CACHE_KEY_ALL);
  } catch (err) {
    // Ignore
  }
}

function parseTeachersRows_(values) {
  const list = [];
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const id = String(row[0] || '').trim();
    const name = String(row[1] || '').trim();
    if (!id || !name) continue;
    const dept = String(row[2] || '').trim() || 'ครูผู้สอน';
    const rawPeriod = row[3];
    const periodNum = rawPeriod === '' || rawPeriod === null || rawPeriod === undefined ? null : Number(rawPeriod);
    const periodId = (periodNum === 1 || periodNum === 2 || periodNum === 3) ? periodNum : null;
    const updatedAt = String(row[4] || '').trim();

    list.push({
      id: id,
      name: name,
      dept: dept,
      periodId: periodId,
      updatedAt: updatedAt,
    });
  }
  return list;
}

function readTeachers_(ss) {
  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  return parseTeachersRows_(values);
}

function readDressImages_(ss) {
  const result = { 1: [], 2: [], 3: [] };
  const sheet = ss.getSheetByName(SHEET_DRESS_IMAGES);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return result;

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const id = String(row[0] || '').trim();
    const periodId = Number(row[1]);
    const caption = String(row[2] || '').trim();
    const driveFileId = String(row[3] || '').trim();
    const imageUrl = String(row[4] || '').trim();
    const createdAt = String(row[5] || '').trim();

    if (!id || !(periodId === 1 || periodId === 2 || periodId === 3) || !imageUrl) continue;

    result[periodId].push({
      id: id,
      periodId: periodId,
      caption: caption,
      driveFileId: driveFileId,
      imageUrl: imageUrl,
      dataUrl: imageUrl,
      createdAt: createdAt,
    });
  }
  return result;
}

// ============================================================================
// 4. SETTINGS & ADMIN PIN MANAGEMENT
// ============================================================================
function getSetting_(ss, key, defaultValue) {
  const sheet = ss.getSheetByName(SHEET_SETTINGS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return defaultValue;
  const values = sheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === key) {
      return String(values[i][1]).trim();
    }
  }
  return defaultValue;
}

function setSetting_(ss, key, value) {
  const sheet = ss.getSheetByName(SHEET_SETTINGS);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const values = sheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][0]).trim() === key) {
        sheet.getRange(i + 2, 2).setNumberFormat('@').setValue(String(value));
        return;
      }
    }
  }
  const nextRow = Math.max(2, lastRow + 1);
  sheet.getRange(nextRow, 1, 1, 2).setNumberFormat('@').setValues([[String(key), String(value)]]);
}

function verifyAdminPin_(ss, inputPin) {
  const currentPin = getSetting_(ss, 'adminPin', DEFAULT_ADMIN_PIN);
  const candidate = String(inputPin || '').trim();
  return candidate.length === 6 && candidate === currentPin;
}

function handleChangePin_(ss, payload) {
  const newPin = String(payload.newPin || '').trim();
  if (!/^\d{6}$/.test(newPin)) {
    return { ok: false, error: 'รหัส PIN ใหม่ต้องเป็นตัวเลข 6 หลักเท่านั้น' };
  }
  setSetting_(ss, 'adminPin', newPin);
  appendAuditLog_(ss, 'CHANGE_PIN', 'Admin', 'เปลี่ยนรหัส PIN ผู้ดูแลระบบเรียบร้อย');
  return { ok: true, message: 'เปลี่ยนรหัส PIN เรียบร้อยแล้ว' };
}

// ============================================================================
// 5. TEACHER REGISTRATION & MANAGEMENT HANDLERS
// ============================================================================
function handleRegister_(ss, payload) {
  const teacherId = String(payload.teacherId || '').trim();
  const periodId = Number(payload.periodId);

  if (!teacherId) {
    return { ok: false, error: 'ไม่พบรหัสคุณครู' };
  }
  if (!(periodId === 1 || periodId === 2 || periodId === 3)) {
    return { ok: false, error: 'ช่วงเวลาที่เลือกไม่ถูกต้อง (ต้องเป็นช่วงที่ ๑ - ๓)' };
  }

  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { ok: false, error: 'ยังไม่มีรายชื่อครูในฐานข้อมูล' };
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === teacherId) {
      const prevPeriod = values[i][3];
      const hasExistingPeriod = prevPeriod !== '' && prevPeriod !== null && prevPeriod !== undefined;
      if (hasExistingPeriod && !verifyAdminPin_(ss, payload.pin)) {
        return {
          ok: false,
          error: 'คุณครูรายชื่อนี้ลงทะเบียนแล้ว หากต้องการแก้ไขหรือยกเลิก กรุณาแจ้งผู้ดูแลระบบ (แอดมิน)',
        };
      }

      const teacherName = String(values[i][1] || '').trim();
      const timestamp = getThaiTimestamp_();

      sheet.getRange(i + 2, 4, 1, 2).setValues([[periodId, timestamp]]);
      values[i][3] = periodId;
      values[i][4] = timestamp;

      appendAuditLog_(
        ss,
        hasExistingPeriod ? 'ADMIN_UPDATE_PERIOD' : 'REGISTER',
        hasExistingPeriod ? 'Admin' : teacherName,
        hasExistingPeriod
          ? 'แก้ไขช่วงเวลาของ ' + teacherName + ' จากช่วงที่ ' + prevPeriod + ' เป็นช่วงที่ ' + periodId
          : 'ลงทะเบียนเข้าร่วมช่วงที่ ' + periodId
      );

      // Build response from in-memory rows and update RAM cache directly (0 extra Sheet reads)
      const updatedTeachers = parseTeachersRows_(values);
      updateCachedTeachers_(updatedTeachers, timestamp);
      const updatedTeacher = updatedTeachers.find(function (t) { return t.id === teacherId; });
      return {
        ok: true,
        teacher: updatedTeacher,
        teachers: updatedTeachers,
        serverTime: timestamp,
      };
    }
  }

  return { ok: false, error: 'ไม่พบรายชื่อคุณครูนี้ในระบบ (อาจมีการอัปเดตรายชื่อใหม่ กรุณารีเฟรชหน้าเว็บ)' };
}

function handleCancelRegistration_(ss, payload) {
  const teacherId = String(payload.teacherId || '').trim();
  if (!teacherId) {
    return { ok: false, error: 'ไม่พบรหัสคุณครูที่ต้องการยกเลิก' };
  }

  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { ok: false, error: 'ไม่พบข้อมูลครู' };
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === teacherId) {
      const teacherName = String(values[i][1] || '').trim();
      const prevPeriod = values[i][3];
      sheet.getRange(i + 2, 4, 1, 2).setValues([['', '']]);
      appendAuditLog_(ss, 'ADMIN_CANCEL', 'Admin', 'ยกเลิกการลงทะเบียนของ ' + teacherName + ' (เดิมช่วงที่ ' + (prevPeriod || '-') + ')');
      invalidateCache_();
      return {
        ok: true,
        teachers: readTeachers_(ss),
        message: 'ยกเลิกการลงทะเบียนของ ' + teacherName + ' เรียบร้อยแล้ว',
      };
    }
  }

  return { ok: false, error: 'ไม่พบรายชื่อคุณครูที่ระบุ' };
}

function handleAddTeacher_(ss, payload) {
  const name = String(payload.name || '').replace(/\s+/g, ' ').trim();
  const dept = String(payload.dept || '').replace(/\s+/g, ' ').trim() || 'ครูผู้สอน';

  if (!name) {
    return { ok: false, error: 'กรุณากรอกชื่อ - นามสกุลคุณครู' };
  }

  const existing = readTeachers_(ss);
  const dup = existing.some(function (t) {
    return t.name.trim().toLowerCase() === name.toLowerCase();
  });
  if (dup) {
    return { ok: false, error: 'มีรายชื่อ "' + name + '" อยู่ในระบบแล้ว' };
  }

  const newId = 't_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  sheet.appendRow([newId, name, dept, '', '']);
  appendAuditLog_(ss, 'ADD_TEACHER', 'Admin', 'เพิ่มรายชื่อ ' + name + ' (' + dept + ')');
  invalidateCache_();

  return {
    ok: true,
    teachers: readTeachers_(ss),
    message: 'เพิ่มรายชื่อ ' + name + ' เรียบร้อยแล้ว',
  };
}

function handleDeleteTeacher_(ss, payload) {
  const teacherId = String(payload.teacherId || '').trim();
  if (!teacherId) {
    return { ok: false, error: 'ไม่พบรหัสคุณครูที่ต้องการลบ' };
  }

  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { ok: false, error: 'ไม่พบรายชื่อครูในระบบ' };
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === teacherId) {
      const removedName = String(values[i][1] || '').trim();
      sheet.deleteRow(i + 2);
      appendAuditLog_(ss, 'DELETE_TEACHER', 'Admin', 'ลบรายชื่อ ' + removedName);
      invalidateCache_();
      return {
        ok: true,
        teachers: readTeachers_(ss),
        message: 'ลบรายชื่อ ' + removedName + ' ออกจากระบบแล้ว',
      };
    }
  }

  return { ok: false, error: 'ไม่พบรายชื่อคุณครูที่ต้องการลบ' };
}

function handleImportTeachers_(ss, payload) {
  const replaceAll = Boolean(payload.replaceAll);
  const rawList = Array.isArray(payload.list) ? payload.list : [];

  const cleanedList = [];
  const seenInUpload = {};
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] || {};
    const name = String(item.name || '').replace(/\s+/g, ' ').trim();
    const dept = String(item.dept || '').replace(/\s+/g, ' ').trim() || 'ครูผู้สอน';
    if (!name) continue;
    const key = name.toLowerCase();
    if (seenInUpload[key]) continue;
    seenInUpload[key] = true;
    cleanedList.push({ name: name, dept: dept });
  }

  if (cleanedList.length === 0) {
    return { ok: false, error: 'ไม่พบรายชื่อที่สามารถนำเข้าได้' };
  }

  const existing = readTeachers_(ss);
  const existingMap = {};
  for (let i = 0; i < existing.length; i++) {
    existingMap[existing[i].name.trim().toLowerCase()] = existing[i];
  }

  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const nowBase = Date.now();
  let affectedCount = 0;

  if (replaceAll) {
    const rowsToWrite = cleanedList.map(function (item, idx) {
      const prev = existingMap[item.name.toLowerCase()];
      return [
        prev ? prev.id : ('t_' + nowBase + '_' + idx),
        item.name,
        item.dept,
        prev && prev.periodId ? prev.periodId : '',
        prev && prev.updatedAt ? prev.updatedAt : '',
      ];
    });

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 5).clearContent();
    }
    sheet.getRange(2, 1, rowsToWrite.length, 5).setValues(rowsToWrite);
    affectedCount = rowsToWrite.length;
    appendAuditLog_(ss, 'IMPORT_REPLACE', 'Admin', 'นำเข้าแทนที่รายชื่อทั้งหมด ' + affectedCount + ' คน');
  } else {
    const rowsToAppend = [];
    for (let i = 0; i < cleanedList.length; i++) {
      const item = cleanedList[i];
      const key = item.name.toLowerCase();
      if (!existingMap[key]) {
        rowsToAppend.push([
          't_' + nowBase + '_' + i,
          item.name,
          item.dept,
          '',
          '',
        ]);
        existingMap[key] = true;
      }
    }
    if (rowsToAppend.length > 0) {
      const startRow = Math.max(2, sheet.getLastRow() + 1);
      sheet.getRange(startRow, 1, rowsToAppend.length, 5).setValues(rowsToAppend);
    }
    affectedCount = rowsToAppend.length;
    appendAuditLog_(ss, 'IMPORT_APPEND', 'Admin', 'นำเข้าเพิ่มต่อท้ายจำนวน ' + affectedCount + ' คน');
  }

  invalidateCache_();
  return {
    ok: true,
    addedCount: affectedCount,
    replaceAll: replaceAll,
    teachers: readTeachers_(ss),
  };
}

function handleResetRegistrations_(ss) {
  const sheet = ss.getSheetByName(SHEET_TEACHERS);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const count = lastRow - 1;
    const emptyPairs = [];
    for (let i = 0; i < count; i++) {
      emptyPairs.push(['', '']);
    }
    sheet.getRange(2, 4, count, 2).setValues(emptyPairs);
  }
  appendAuditLog_(ss, 'RESET_ALL', 'Admin', 'ล้างข้อมูลการลงทะเบียนของครูทั้งหมด');
  invalidateCache_();

  return {
    ok: true,
    teachers: readTeachers_(ss),
    message: 'ล้างข้อมูลการลงทะเบียนทั้งหมดเรียบร้อยแล้ว',
  };
}

// ============================================================================
// 6. DRESS CODE IMAGES (GOOGLE DRIVE STORAGE)
// ============================================================================
function getOrCreateDressFolder_(ss) {
  const savedFolderId = getSetting_(ss, 'driveFolderId', '');
  if (savedFolderId) {
    try {
      const existingFolder = DriveApp.getFolderById(savedFolderId);
      if (!existingFolder.isTrashed()) {
        return existingFolder;
      }
    } catch (err) {
      // Folder deleted or inaccessible; recreate below
    }
  }

  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  let folder;
  if (folders.hasNext()) {
    folder = folders.next();
  } else {
    folder = DriveApp.createFolder(DRIVE_FOLDER_NAME);
  }

  try {
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) {
    // Some Workspace domains restrict folder sharing; per-file sharing will also be attempted
  }

  setSetting_(ss, 'driveFolderId', folder.getId());
  return folder;
}

function handleUploadDressImages_(ss, payload) {
  const periodId = Number(payload.periodId);
  if (!(periodId === 1 || periodId === 2 || periodId === 3)) {
    return { ok: false, error: 'ช่วงเวลาไม่ถูกต้อง' };
  }

  const images = Array.isArray(payload.images) ? payload.images : [];
  if (images.length === 0) {
    return { ok: false, error: 'ไม่พบไฟล์รูปภาพที่อัปโหลด' };
  }

  const folder = getOrCreateDressFolder_(ss);
  const sheet = ss.getSheetByName(SHEET_DRESS_IMAGES);
  const nowStr = getThaiTimestamp_();
  let uploadedCount = 0;

  for (let i = 0; i < images.length; i++) {
    const img = images[i] || {};
    const dataUrl = String(img.dataUrl || '');
    const caption = String(img.caption || ('dress_p' + periodId + '_' + (i + 1) + '.jpg')).trim();

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) continue;

    const mimeType = match[1];
    const base64Data = match[2];
    const ext = mimeType.indexOf('png') !== -1 ? '.png' : (mimeType.indexOf('webp') !== -1 ? '.webp' : '.jpg');
    const safeFileName = 'period' + periodId + '_' + Date.now() + '_' + i + ext;

    const bytes = Utilities.base64Decode(base64Data);
    const blob = Utilities.newBlob(bytes, mimeType, safeFileName);
    const file = folder.createFile(blob);

    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      // Fallback if domain restricts ANYONE_WITH_LINK
    }

    const fileId = file.getId();
    const imageUrl = 'https://lh3.googleusercontent.com/d/' + fileId + '=w1200';
    const recordId = 'img_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 1000);

    sheet.appendRow([recordId, periodId, caption, fileId, imageUrl, nowStr]);
    uploadedCount++;
  }

  if (uploadedCount === 0) {
    return { ok: false, error: 'ไม่สามารถอัปโหลดรูปภาพได้ (รูปแบบไฟล์ไม่ถูกต้อง)' };
  }

  appendAuditLog_(ss, 'UPLOAD_DRESS', 'Admin', 'อัปโหลดรูปชุดช่วงที่ ' + periodId + ' จำนวน ' + uploadedCount + ' รูป');
  invalidateCache_();

  return {
    ok: true,
    uploadedCount: uploadedCount,
    dressImages: readDressImages_(ss),
  };
}

function handleDeleteDressImage_(ss, payload) {
  const imageId = String(payload.imageId || '').trim();
  if (!imageId) {
    return { ok: false, error: 'ไม่พบรหัสรูปภาพที่ต้องการลบ' };
  }

  const sheet = ss.getSheetByName(SHEET_DRESS_IMAGES);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { ok: false, error: 'ไม่พบข้อมูลรูปภาพ' };
  }

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  let targetRowIdx = -1;
  let targetFileId = '';

  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === imageId) {
      targetRowIdx = i + 2;
      targetFileId = String(values[i][3] || '').trim();
      break;
    }
  }

  if (targetRowIdx === -1) {
    return { ok: false, error: 'ไม่พบรูปภาพที่ระบุ' };
  }

  // Check if another period still references the same Drive file (via copy feature)
  let refCount = 0;
  if (targetFileId) {
    for (let i = 0; i < values.length; i++) {
      if (String(values[i][3] || '').trim() === targetFileId) {
        refCount++;
      }
    }
  }

  sheet.deleteRow(targetRowIdx);

  if (targetFileId && refCount <= 1) {
    try {
      DriveApp.getFileById(targetFileId).setTrashed(true);
    } catch (err) {
      // Ignore Drive trash error if already removed
    }
  }

  appendAuditLog_(ss, 'DELETE_DRESS', 'Admin', 'ลบรูปชุดรหัส ' + imageId);
  invalidateCache_();

  return {
    ok: true,
    dressImages: readDressImages_(ss),
  };
}

function handleCopyDressImages_(ss, payload) {
  const fromId = Number(payload.fromPeriodId);
  const toId = Number(payload.toPeriodId);

  if (!(fromId === 1 || fromId === 2 || fromId === 3) || !(toId === 1 || toId === 2 || toId === 3) || fromId === toId) {
    return { ok: false, error: 'ช่วงเวลาต้นทางหรือปลายทางไม่ถูกต้อง' };
  }

  const sheet = ss.getSheetByName(SHEET_DRESS_IMAGES);
  const lastRow = sheet.getLastRow();
  const current = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 6).getValues() : [];

  const sourceRows = current.filter(function (row) {
    return Number(row[1]) === fromId && String(row[4] || '').trim() !== '';
  });

  if (sourceRows.length === 0) {
    return { ok: false, error: 'ไม่พบรูปภาพในช่วงเวลาต้นทาง' };
  }

  // Keep rows from other periods (replace target period's images)
  const remainingRows = current.filter(function (row) {
    return Number(row[1]) !== toId;
  });

  const nowStr = getThaiTimestamp_();
  const copiedRows = sourceRows.map(function (row, idx) {
    return [
      'img_' + Date.now() + '_cp_' + idx + '_' + Math.floor(Math.random() * 1000),
      toId,
      row[2],
      row[3],
      row[4],
      nowStr,
    ];
  });

  const finalRows = remainingRows.concat(copiedRows);
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 6).clearContent();
  }
  if (finalRows.length > 0) {
    sheet.getRange(2, 1, finalRows.length, 6).setValues(finalRows);
  }

  appendAuditLog_(ss, 'COPY_DRESS', 'Admin', 'คัดลอกรูปชุดจากช่วงที่ ' + fromId + ' ไปยังช่วงที่ ' + toId + ' (' + copiedRows.length + ' รูป)');
  invalidateCache_();

  return {
    ok: true,
    dressImages: readDressImages_(ss),
  };
}

// ============================================================================
// 7. UTILITIES
// ============================================================================
function appendAuditLog_(ss, action, actor, detail) {
  try {
    const sheet = ss.getSheetByName(SHEET_AUDIT_LOG);
    if (!sheet) return;
    sheet.appendRow([getThaiTimestamp_(), action, actor, detail]);
  } catch (err) {
    // Non-blocking audit log
  }
}

function getThaiTimestamp_() {
  const now = new Date();
  const tz = 'Asia/Bangkok';
  const day = Utilities.formatDate(now, tz, 'dd');
  const month = Utilities.formatDate(now, tz, 'MM');
  const yearBE = Number(Utilities.formatDate(now, tz, 'yyyy')) + 543;
  const time = Utilities.formatDate(now, tz, 'HH:mm');
  return day + '/' + month + '/' + yearBE + ' ' + time + ' น.';
}
