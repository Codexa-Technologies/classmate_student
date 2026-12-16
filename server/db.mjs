import { DatabaseSync } from 'node:sqlite'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
export const dataDir = path.join(root, 'data')
export const uploadDir = path.join(root, 'uploads')
fs.mkdirSync(dataDir, { recursive: true })
fs.mkdirSync(uploadDir, { recursive: true })

export const db = new DatabaseSync(path.join(dataDir, 'nexus.db'))
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

export function colomboDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function colomboNow() {
  return {
    date: colomboDate(),
    weekday: new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Colombo', weekday: 'long' }).format(new Date()),
    time: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()),
  }
}

export function previousMonth(period) {
  const [year, month] = period.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 2, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function schema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS institutes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      receipt_note TEXT
    );
    CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      address TEXT,
      phone TEXT
    );
    CREATE TABLE IF NOT EXISTS academic_years (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      name TEXT NOT NULL,
      starts_on TEXT,
      ends_on TEXT,
      is_active INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      username TEXT UNIQUE,
      email TEXT UNIQUE,
      phone TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT 'en',
      status TEXT NOT NULL DEFAULT 'active',
      photo TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS students (
      user_id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      student_code TEXT NOT NULL,
      school TEXT,
      grade TEXT,
      stream TEXT,
      medium TEXT,
      guardian_name TEXT,
      guardian_phone TEXT,
      parent_user_id TEXT,
      branch_id TEXT,
      registered_on TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      name TEXT NOT NULL,
      level TEXT NOT NULL,
      stream TEXT
    );
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      name TEXT NOT NULL,
      level TEXT NOT NULL,
      stream TEXT,
      medium TEXT NOT NULL,
      kind TEXT NOT NULL,
      mode TEXT NOT NULL,
      teacher_id TEXT NOT NULL,
      academic_year_id TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      monthly_fee INTEGER NOT NULL,
      registration_fee INTEGER NOT NULL,
      capacity INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active'
    );
    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      class_id TEXT NOT NULL,
      institute_id TEXT NOT NULL,
      name TEXT NOT NULL,
      day TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      hall TEXT,
      teacher_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      discount_lkr INTEGER NOT NULL DEFAULT 0,
      scholarship INTEGER NOT NULL DEFAULT 0,
      enrolled_on TEXT NOT NULL,
      UNIQUE (student_user_id, batch_id)
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      enrollment_id TEXT,
      batch_id TEXT,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      period TEXT,
      amount_lkr INTEGER NOT NULL,
      discount_lkr INTEGER NOT NULL DEFAULT 0,
      due_on TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      amount_lkr INTEGER NOT NULL,
      method TEXT NOT NULL,
      status TEXT NOT NULL,
      reference TEXT,
      receipt_path TEXT,
      notes TEXT,
      submitted_by TEXT NOT NULL,
      verified_by TEXT,
      verified_at TEXT,
      receipt_no TEXT,
      paid_on TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      held_on TEXT NOT NULL,
      topic TEXT,
      created_by TEXT NOT NULL,
      UNIQUE (batch_id, held_on)
    );
    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      status TEXT NOT NULL,
      method TEXT NOT NULL,
      marked_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (session_id, student_user_id)
    );
    CREATE TABLE IF NOT EXISTS exams (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      name TEXT NOT NULL,
      held_on TEXT NOT NULL,
      total_marks INTEGER NOT NULL,
      created_by TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS marks (
      id TEXT PRIMARY KEY,
      exam_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      marks REAL NOT NULL,
      UNIQUE (exam_id, student_user_id)
    );
    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      teacher_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      filename TEXT NOT NULL,
      stored_name TEXT NOT NULL,
      mime TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      material_id TEXT NOT NULL,
      student_user_id TEXT NOT NULL,
      note TEXT,
      filename TEXT,
      stored_name TEXT,
      mime TEXT,
      size_bytes INTEGER,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      batch_id TEXT,
      audience TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      institute_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      channel TEXT NOT NULL,
      delivery_status TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_users_institute ON users (institute_id, role);
    CREATE INDEX IF NOT EXISTS idx_students_institute ON students (institute_id);
    CREATE INDEX IF NOT EXISTS idx_payments_institute ON payments (institute_id, status, paid_on);
  `)
}

function insertUser(row) {
  db.prepare(`INSERT INTO users
    (id, institute_id, role, name, username, email, phone, password_hash, language, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en', ?, ?)`).run(
    row.id, row.instituteId, row.role, row.name, row.username, row.email, row.phone, row.hash, row.status, row.createdAt,
  )
}

function seed() {
  const version = db.prepare(`SELECT value FROM meta WHERE key = 'schema'`).get()
  if (version?.value === '1') return
  if (version) throw new Error('Database schema changed. Delete server/data/nexus.db and start again.')

  const hash = bcrypt.hashSync('Nexus@2026', 10)
  const today = colomboDate()
  const month = today.slice(0, 7)
  const prev = previousMonth(month)
  const createdAt = new Date().toISOString()
  const noteName = 'cm-functions-note.txt'
  fs.writeFileSync(path.join(uploadDir, noteName), [
    'NexusClass lecture note',
    '2027 A/L Combined Mathematics — Functions',
    '',
    'This file is stored by the Aurora Tuition institute.',
    'Students enrolled in the Sunday batch can open it.',
    'A student in another institute cannot.',
  ].join('\n'))

  const tx = db.prepare('SELECT 1')
  tx.get()
  db.exec('BEGIN')
  try {
    db.prepare(`INSERT INTO institutes (id, name, slug, phone, email, address, city, receipt_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      'inst_aurora', 'Aurora Tuition', 'aurora', '+94112555001', 'hello@aurora.lk',
      '42 Reid Avenue', 'Colombo 07', 'Thank you for learning with Aurora Tuition.',
    )
    db.prepare(`INSERT INTO institutes (id, name, slug, phone, email, address, city, receipt_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      'inst_hilltop', 'Hilltop Classes', 'hilltop', '+94812223344', 'office@hilltop.lk',
      '12 Hill Street', 'Kandy', 'Hilltop Classes receipt.',
    )
    db.prepare(`INSERT INTO branches (id, institute_id, name, code, address, phone) VALUES (?, ?, ?, ?, ?, ?)`).run(
      'br_cmb', 'inst_aurora', 'Colombo 07', 'CMB', '42 Reid Avenue, Colombo 07', '+94112555001',
    )
    db.prepare(`INSERT INTO branches (id, institute_id, name, code, address, phone) VALUES (?, ?, ?, ?, ?, ?)`).run(
      'br_nug', 'inst_aurora', 'Nugegoda', 'NUG', '188 High Level Road, Nugegoda', '+94112888002',
    )
    db.prepare(`INSERT INTO branches (id, institute_id, name, code, address, phone) VALUES (?, ?, ?, ?, ?, ?)`).run(
      'br_kandy', 'inst_hilltop', 'Kandy', 'KDY', '12 Hill Street, Kandy', '+94812223344',
    )
    db.prepare(`INSERT INTO academic_years (id, institute_id, name, starts_on, ends_on, is_active) VALUES (?, ?, ?, ?, ?, 1)`).run(
      'yr_2027', 'inst_aurora', '2027', '2026-01-01', '2027-12-31',
    )
    db.prepare(`INSERT INTO academic_years (id, institute_id, name, starts_on, ends_on, is_active) VALUES (?, ?, ?, ?, ?, 0)`).run(
      'yr_2026', 'inst_aurora', '2026', '2025-01-01', '2026-12-31',
    )
    db.prepare(`INSERT INTO academic_years (id, institute_id, name, starts_on, ends_on, is_active) VALUES (?, ?, ?, ?, ?, 1)`).run(
      'yr_hill', 'inst_hilltop', '2027', '2026-01-01', '2027-12-31',
    )

    const people = [
      ['u_owner', 'inst_aurora', 'owner', 'Nimal Perera', 'nimal', 'nimal@aurora.lk', '+94711234001', 'active'],
      ['u_kavindi', 'inst_aurora', 'teacher', 'Kavindi Silva', 'kavindi', 'kavindi@aurora.lk', '+94711234002', 'active'],
      ['u_ruwan', 'inst_aurora', 'teacher', 'Ruwan Fernando', 'ruwan', 'ruwan@aurora.lk', '+94711234003', 'active'],
      ['u_ishara', 'inst_aurora', 'teacher', 'Ishara Madushanka', 'ishara', 'ishara@aurora.lk', '+94711234004', 'pending'],
      ['u_amaya', 'inst_aurora', 'student', 'Amaya Jayawardena', 'amaya', 'amaya@aurora.lk', '+94771234567', 'active'],
      ['u_yasiru', 'inst_aurora', 'student', 'Yasiru Fernando', 'yasiru', 'yasiru@aurora.lk', '+94771234568', 'active'],
      ['u_thisara', 'inst_aurora', 'student', 'Thisara Bandara', 'thisara', 'thisara@aurora.lk', '+94771234569', 'active'],
      ['u_senuri', 'inst_aurora', 'student', 'Senuri Perera', 'senuri', 'senuri@aurora.lk', '+94771234570', 'active'],
      ['u_hirun', 'inst_aurora', 'student', 'Hirun Fernando', 'hirun', 'hirun@aurora.lk', '+94771234571', 'active'],
      ['u_sandun', 'inst_aurora', 'parent', 'Sandun Jayawardena', 'sandun', 'sandun@aurora.lk', '+94771234580', 'active'],
      ['u_kumari', 'inst_aurora', 'parent', 'Kumari Fernando', 'kumari', 'kumari@aurora.lk', '+94771234581', 'active'],
      ['u_cashier', 'inst_aurora', 'cashier', 'Dilini Fernando', 'dilini', 'dilini@aurora.lk', '+94711234009', 'active'],
      ['u_hill', 'inst_hilltop', 'owner', 'Chamara Gunasekara', 'chamara', 'owner@hilltop.lk', '+94717888001', 'active'],
    ]
    for (const [id, instituteId, role, name, username, email, phone, status] of people) {
      insertUser({ id, instituteId, role, name, username, email, phone, hash, status, createdAt })
    }

    const studentRows = [
      ['u_amaya', 'NX-2026-CMB-0001', 'Visakha Vidyalaya', 'A/L 2027', 'physical', 'en', 'Sandun Jayawardena', '+94771234580', 'u_sandun'],
      ['u_yasiru', 'NX-2026-CMB-0002', 'Ananda College', 'A/L 2027', 'physical', 'en', 'Nadeeka Fernando', '+94771110002', null],
      ['u_thisara', 'NX-2026-CMB-0003', 'Royal College', 'A/L 2026', 'physical', 'en', 'Bandara', '+94771110003', null],
      ['u_senuri', 'NX-2026-CMB-0004', 'Devi Balika Vidyalaya', 'O/L 2027', null, 'si', 'Perera', '+94771110004', null],
      ['u_hirun', 'NX-2026-CMB-0005', 'Royal College', 'Grade 5', null, 'si', 'Kumari Fernando', '+94771234581', 'u_kumari'],
    ]
    for (const [userId, code, school, grade, stream, medium, guardian, gphone, parent] of studentRows) {
      db.prepare(`INSERT INTO students
        (user_id, institute_id, student_code, school, grade, stream, medium, guardian_name, guardian_phone, parent_user_id, branch_id, registered_on)
        VALUES (?, 'inst_aurora', ?, ?, ?, ?, ?, ?, ?, ?, 'br_cmb', ?)`).run(
        userId, code, school, grade, stream, medium, guardian, gphone, parent, '2026-01-12',
      )
    }

    const subjects = [
      ['sub_cm', 'Combined Mathematics', 'AL', 'physical'],
      ['sub_phy', 'Physics', 'AL', 'physical'],
      ['sub_chem', 'Chemistry', 'AL', 'physical'],
      ['sub_ol', 'Mathematics', 'OL', null],
      ['sub_g5', 'Scholarship Mathematics', 'GRADE5', null],
    ]
    for (const [id, name, level, stream] of subjects) {
      db.prepare(`INSERT INTO subjects (id, institute_id, name, level, stream) VALUES (?, 'inst_aurora', ?, ?, ?)`).run(id, name, level, stream)
    }

    const classes = [
      ['cls_cm', 'sub_cm', '2027 A/L Combined Mathematics', 'AL', 'physical', 'en', 'theory', 'physical', 'u_kavindi', 'yr_2027', 'br_cmb', 4500, 2000, 40],
      ['cls_phy', 'sub_phy', '2027 A/L Physics Theory', 'AL', 'physical', 'en', 'theory', 'hybrid', 'u_kavindi', 'yr_2027', 'br_cmb', 4000, 2000, 35],
      ['cls_chem', 'sub_chem', '2026 A/L Chemistry Revision', 'AL', 'physical', 'en', 'revision', 'physical', 'u_ruwan', 'yr_2026', 'br_nug', 3500, 1000, 30],
      ['cls_ol', 'sub_ol', '2027 O/L Mathematics', 'OL', null, 'si', 'theory', 'physical', 'u_kavindi', 'yr_2027', 'br_cmb', 3000, 1500, 45],
      ['cls_g5', 'sub_g5', 'Grade 5 Scholarship Mathematics', 'GRADE5', null, 'si', 'paper', 'physical', 'u_ruwan', 'yr_2027', 'br_cmb', 2500, 1500, 25],
    ]
    for (const row of classes) {
      db.prepare(`INSERT INTO classes
        (id, institute_id, subject_id, name, level, stream, medium, kind, mode, teacher_id, academic_year_id, branch_id, monthly_fee, registration_fee, capacity, status)
        VALUES (?, 'inst_aurora', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`).run(...row)
    }

    const batches = [
      ['bat_cm', 'cls_cm', 'Sunday Theory', 'Sunday', '08:00', '12:00', 'Hall A', 'u_kavindi'],
      ['bat_phy', 'cls_phy', 'Saturday Theory', 'Saturday', '13:00', '17:00', 'Hall B / Zoom', 'u_kavindi'],
      ['bat_chem', 'cls_chem', 'Wednesday Revision', 'Wednesday', '15:30', '18:30', 'Nugegoda Hall', 'u_ruwan'],
      ['bat_ol', 'cls_ol', 'Friday Paper', 'Friday', '14:00', '17:00', 'Hall A', 'u_kavindi'],
      ['bat_g5', 'cls_g5', 'Sunday Paper', 'Sunday', '07:30', '10:30', 'Hall C', 'u_ruwan'],
    ]
    for (const row of batches) {
      db.prepare(`INSERT INTO batches
        (id, class_id, institute_id, name, day, start_time, end_time, hall, teacher_id)
        VALUES (?, ?, 'inst_aurora', ?, ?, ?, ?, ?, ?)`).run(...row)
    }

    const enrollments = [
      ['en_amaya_cm', 'u_amaya', 'bat_cm', 0, 0],
      ['en_yasiru_cm', 'u_yasiru', 'bat_cm', 0, 0],
      ['en_amaya_phy', 'u_amaya', 'bat_phy', 0, 0],
      ['en_thisara_chem', 'u_thisara', 'bat_chem', 0, 0],
      ['en_senuri_ol', 'u_senuri', 'bat_ol', 0, 1],
      ['en_hirun_g5', 'u_hirun', 'bat_g5', 0, 0],
    ]
    for (const [id, student, batch, discount, scholarship] of enrollments) {
      db.prepare(`INSERT INTO enrollments
        (id, institute_id, student_user_id, batch_id, status, discount_lkr, scholarship, enrolled_on)
        VALUES (?, 'inst_aurora', ?, ?, 'active', ?, ?, '2026-01-12')`).run(id, student, batch, discount, scholarship)
    }

    const invoices = [
      ['inv_amaya_cm_reg', 'u_amaya', 'en_amaya_cm', 'bat_cm', 'registration', 'Registration — Combined Mathematics', null, 2000, 0, 'active'],
      ['inv_amaya_cm_prev', 'u_amaya', 'en_amaya_cm', 'bat_cm', 'monthly', `Monthly fee ${prev}`, prev, 4500, 0, 'active'],
      ['inv_amaya_cm_now', 'u_amaya', 'en_amaya_cm', 'bat_cm', 'monthly', `Monthly fee ${month}`, month, 4500, 0, 'active'],
      ['inv_yasiru_cm_now', 'u_yasiru', 'en_yasiru_cm', 'bat_cm', 'monthly', `Monthly fee ${month}`, month, 4500, 0, 'active'],
      ['inv_amaya_phy_now', 'u_amaya', 'en_amaya_phy', 'bat_phy', 'monthly', `Monthly fee ${month}`, month, 4000, 0, 'active'],
      ['inv_thisara_now', 'u_thisara', 'en_thisara_chem', 'bat_chem', 'monthly', `Monthly fee ${month}`, month, 3500, 0, 'active'],
      ['inv_senuri_now', 'u_senuri', 'en_senuri_ol', 'bat_ol', 'monthly', `Monthly fee ${month} — scholarship`, month, 3000, 0, 'exempt'],
      ['inv_hirun_reg', 'u_hirun', 'en_hirun_g5', 'bat_g5', 'registration', 'Registration — Grade 5 Scholarship', null, 1500, 0, 'active'],
      ['inv_amaya_tute', 'u_amaya', 'en_amaya_cm', 'bat_cm', 'tute', 'Combined Mathematics tute — Functions', month, 800, 0, 'active'],
    ]
    for (const row of invoices) {
      db.prepare(`INSERT INTO invoices
        (id, institute_id, student_user_id, enrollment_id, batch_id, type, label, period, amount_lkr, discount_lkr, due_on, status, created_at)
        VALUES (?, 'inst_aurora', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(...row.slice(0, 9), today, row[9], createdAt)
    }

    const payments = [
      ['pay_reg', 'inv_amaya_cm_reg', 'u_amaya', 2000, 'cash', 'verified', 'Counter', null, 'Registration collected at the desk', 'u_cashier', 'u_cashier', createdAt, 'R-2026-00001', '2026-01-12'],
      ['pay_prev', 'inv_amaya_cm_prev', 'u_amaya', 4500, 'cash', 'verified', 'Counter', null, 'November class fee', 'u_cashier', 'u_cashier', createdAt, 'R-2026-00002', `${prev}-10`],
      ['pay_now', 'inv_amaya_cm_now', 'u_amaya', 4500, 'cash', 'verified', 'Counter', null, 'December class fee', 'u_cashier', 'u_cashier', createdAt, 'R-2026-00003', today],
      ['pay_part', 'inv_thisara_now', 'u_thisara', 2000, 'cash', 'verified', 'Counter', null, 'Partial cash payment', 'u_cashier', 'u_cashier', createdAt, 'R-2026-00004', today],
      ['pay_bank', 'inv_amaya_phy_now', 'u_amaya', 4000, 'bank_transfer', 'pending_verification', 'BOC 812345', null, 'Slip submitted. Not verified.', 'u_amaya', null, null, null, null],
    ]
    for (const row of payments) {
      db.prepare(`INSERT INTO payments
        (id, institute_id, invoice_id, student_user_id, amount_lkr, method, status, reference, receipt_path, notes, submitted_by, verified_by, verified_at, receipt_no, paid_on, created_at)
        VALUES (?, 'inst_aurora', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(...row, createdAt)
    }

    db.prepare(`INSERT INTO sessions (id, institute_id, batch_id, held_on, topic, created_by) VALUES (?, 'inst_aurora', 'bat_cm', ?, 'Functions', 'u_kavindi')`).run('ses_cm', today)
    db.prepare(`INSERT INTO attendance (id, institute_id, session_id, student_user_id, status, method, marked_by, created_at) VALUES (?, 'inst_aurora', 'ses_cm', ?, ?, 'manual', 'u_kavindi', ?)`).run('att_amaya', 'u_amaya', 'present', createdAt)
    db.prepare(`INSERT INTO attendance (id, institute_id, session_id, student_user_id, status, method, marked_by, created_at) VALUES (?, 'inst_aurora', 'ses_cm', ?, ?, 'manual', 'u_kavindi', ?)`).run('att_yasiru', 'u_yasiru', 'late', createdAt)

    db.prepare(`INSERT INTO exams (id, institute_id, batch_id, name, held_on, total_marks, created_by) VALUES ('ex_cm', 'inst_aurora', 'bat_cm', 'Monthly test — Functions', ?, 100, 'u_kavindi')`).run(today)
    db.prepare(`INSERT INTO marks (id, exam_id, student_user_id, marks) VALUES ('mk_amaya', 'ex_cm', 'u_amaya', 82)`).run()
    db.prepare(`INSERT INTO marks (id, exam_id, student_user_id, marks) VALUES ('mk_yasiru', 'ex_cm', 'u_yasiru', 74)`).run()

    db.prepare(`INSERT INTO materials
      (id, institute_id, batch_id, teacher_id, title, category, description, filename, stored_name, mime, size_bytes, created_at)
      VALUES ('mat_cm', 'inst_aurora', 'bat_cm', 'u_kavindi', 'Functions — lecture note', 'Lecture Notes', 'Introductory note for the Sunday batch', 'functions-note.txt', ?, 'text/plain', ?, ?)`).run(
      noteName, fs.statSync(path.join(uploadDir, noteName)).size, createdAt,
    )

    db.prepare(`INSERT INTO announcements (id, institute_id, batch_id, audience, title, body, created_by, created_at)
      VALUES ('ann_1', 'inst_aurora', 'bat_cm', 'batch', 'Bring the functions worksheet', 'Sunday class starts at 8.00 a.m. in Hall A. Bring last week’s worksheet.', 'u_kavindi', ?)`).run(createdAt)

    db.prepare(`INSERT INTO notifications (id, institute_id, user_id, title, body, channel, delivery_status, created_at)
      VALUES ('nt_1', 'inst_aurora', 'u_amaya', 'Class announcement', 'Bring the functions worksheet on Sunday.', 'in_app', 'stored', ?)`).run(createdAt)
    db.prepare(`INSERT INTO notifications (id, institute_id, user_id, title, body, channel, delivery_status, created_at)
      VALUES ('nt_2', 'inst_aurora', 'u_amaya', 'Email not sent', 'Email delivery is not configured, so this announcement was saved in the app only.', 'email', 'not_configured', ?)`).run(createdAt)

    db.prepare(`INSERT INTO meta (key, value) VALUES ('schema', '1')`).run()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

schema()
seed()

export function id() {
  return crypto.randomUUID()
}

export function camel(row) {
  if (!row) return null
  const out = {}
  for (const [key, value] of Object.entries(row)) {
    out[key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())] = value
  }
  return out
}

export function publicUser(row) {
  if (!row) return null
  const copy = camel(row)
  delete copy.passwordHash
  return copy
}

export function notify({ instituteId, userId, title, body, channel = 'in_app', delivery = 'stored' }) {
  db.prepare(`INSERT INTO notifications
    (id, institute_id, user_id, title, body, channel, delivery_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id(), instituteId, userId, title, body, channel, delivery, new Date().toISOString())
}
