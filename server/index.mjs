import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import QRCode from 'qrcode'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  db, uploadDir, camel, publicUser, notify, id, colomboDate, colomboNow,
} from './db.mjs'

const PORT = Number(process.env.PORT || 4787)
const secretPath = path.join(path.dirname(uploadDir), 'data', 'jwt.secret')
if (!fs.existsSync(secretPath)) fs.writeFileSync(secretPath, crypto.randomBytes(32).toString('hex'))
const JWT_SECRET = process.env.JWT_SECRET || fs.readFileSync(secretPath, 'utf8')

const LEVELS = ['AL', 'OL', 'GRADE5', 'GRADE6', 'GRADE7', 'GRADE8', 'GRADE9', 'GRADE10', 'GRADE11', 'OTHER']
const STREAMS = ['physical', 'biological', 'commerce', 'arts', 'technology']
const MEDIUMS = ['si', 'ta', 'en']
const KINDS = ['theory', 'revision', 'paper']
const MODES = ['physical', 'online', 'hybrid']
const MATERIAL_CATEGORIES = ['Lecture Notes', 'Tutorials', 'Past Papers', 'Model Papers', 'Revision Papers', 'Video Lessons', 'Assignments', 'Other']
const FILE_TYPES = new Set([
  'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'video/mp4', 'image/jpeg', 'image/png', 'image/webp', 'text/plain',
])
const SLIP_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => cb(null, `${id()}${path.extname(file.originalname).toLowerCase().slice(0, 10)}`),
})
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, FILE_TYPES.has(file.mimetype)),
})
const slipUpload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, SLIP_TYPES.has(file.mimetype)),
})

const app = express()
app.disable('x-powered-by')
app.use(cors())
app.use(express.json({ limit: '1mb' }))
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  next()
})

const attempts = new Map()
function rateLimit(key) {
  const now = Date.now()
  const recent = (attempts.get(key) || []).filter((time) => now - time < 15 * 60 * 1000)
  if (recent.length >= 10) return false
  recent.push(now)
  attempts.set(key, recent)
  return true
}

function send(res, data, status = 200) {
  res.status(status).json({ ok: true, data })
}
function fail(res, status, error) {
  res.status(status).json({ ok: false, error })
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

function normalizePhone(input) {
  if (!input) return null
  let digits = String(input).replace(/[^\d+]/g, '')
  if (digits.startsWith('+94')) digits = digits.slice(3)
  else if (digits.startsWith('94') && digits.length === 11) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  if (!/^[1-9]\d{8}$/.test(digits)) return null
  return `+94${digits}`
}

function money(value) {
  const amount = Number(value)
  if (!Number.isInteger(amount) || amount < 0 || amount > 1_000_000) return null
  return amount
}

function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return fail(res, 401, 'Sign in required')
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub)
    if (!user || user.status !== 'active') return fail(res, 401, 'This account cannot sign in')
    req.user = user
    next()
  } catch {
    return fail(res, 401, 'Session expired. Sign in again.')
  }
}

function allow(...roles) {
  return (req, res, next) => (roles.includes(req.user.role) ? next() : fail(res, 403, 'You do not have permission for this action'))
}

function sign(user) {
  return jwt.sign({ sub: user.id, role: user.role, instituteId: user.institute_id }, JWT_SECRET, { expiresIn: '12h' })
}

function me(user) {
  const institute = camel(db.prepare('SELECT * FROM institutes WHERE id = ?').get(user.institute_id))
  const student = user.role === 'student' ? presentStudent(user.id) : null
  const children = user.role === 'parent'
    ? db.prepare(`SELECT user_id FROM students WHERE parent_user_id = ? AND institute_id = ?`).all(user.id, user.institute_id).map((row) => presentStudent(row.user_id))
    : []
  return { ...publicUser(user), institute, student, children }
}

function presentStudent(userId) {
  const row = db.prepare(`SELECT u.*, s.student_code, s.school, s.grade, s.stream, s.medium, s.guardian_name, s.guardian_phone, s.parent_user_id, s.branch_id, s.registered_on
    FROM users u JOIN students s ON s.user_id = u.id WHERE u.id = ?`).get(userId)
  return publicUser(row)
}

function studentIds(user) {
  if (user.role === 'owner' || user.role === 'cashier') return null
  if (user.role === 'student') return [user.id]
  if (user.role === 'parent') {
    return db.prepare('SELECT user_id FROM students WHERE parent_user_id = ? AND institute_id = ?').all(user.id, user.institute_id).map((row) => row.user_id)
  }
  return db.prepare(`SELECT DISTINCT e.student_user_id AS id
    FROM enrollments e
    JOIN batches b ON b.id = e.batch_id
    JOIN classes c ON c.id = b.class_id
    WHERE e.institute_id = ? AND (c.teacher_id = ? OR b.teacher_id = ?)`).all(user.institute_id, user.id, user.id).map((row) => row.id)
}

function canSeeStudent(user, studentId) {
  const ids = studentIds(user)
  if (ids === null) {
    const row = db.prepare('SELECT 1 FROM students WHERE user_id = ? AND institute_id = ?').get(studentId, user.institute_id)
    return Boolean(row)
  }
  return ids.includes(studentId)
}

function ownsBatch(user, batchId) {
  const batch = db.prepare('SELECT * FROM batches WHERE id = ? AND institute_id = ?').get(batchId, user.institute_id)
  if (!batch) return null
  if (user.role === 'owner') return batch
  if (user.role === 'teacher' && (batch.teacher_id === user.id || classOf(batch).teacher_id === user.id)) return batch
  return false
}

function classOf(batch) {
  return db.prepare('SELECT * FROM classes WHERE id = ?').get(batch.class_id)
}

function paymentSums(invoiceId) {
  const verified = db.prepare(`SELECT COALESCE(SUM(amount_lkr), 0) AS total FROM payments WHERE invoice_id = ? AND status = 'verified'`).get(invoiceId).total
  const pending = db.prepare(`SELECT COALESCE(SUM(amount_lkr), 0) AS total FROM payments WHERE invoice_id = ? AND status = 'pending_verification'`).get(invoiceId).total
  return { verified, pending }
}

function presentInvoice(row) {
  const sums = paymentSums(row.id)
  const gross = row.amount_lkr
  const discount = row.discount_lkr
  const exempt = row.status === 'exempt' || row.status === 'cancelled'
  const net = exempt ? 0 : Math.max(0, gross - discount)
  const balance = exempt ? 0 : Math.max(0, net - sums.verified)
  let state = 'open'
  if (row.status === 'exempt') state = 'exempt'
  else if (row.status === 'cancelled') state = 'cancelled'
  else if (sums.verified <= 0 && sums.pending > 0) state = 'pending_verification'
  else if (sums.verified <= 0) state = 'open'
  else if (sums.verified < net) state = 'partial'
  else state = 'paid'
  const student = presentStudent(row.student_user_id)
  return {
    ...camel(row),
    studentName: student?.name,
    studentCode: student?.studentCode,
    gross, discount, net,
    verified: sums.verified,
    pending: sums.pending,
    balance,
    state,
  }
}

function nextStudentCode(instituteId, branchCode) {
  const count = db.prepare('SELECT COUNT(*) AS count FROM students WHERE institute_id = ?').get(instituteId).count + 1
  return `NX-${colomboDate().slice(0, 4)}-${branchCode}-${String(count).padStart(4, '0')}`
}

function nextReceipt(instituteId) {
  const count = db.prepare(`SELECT COUNT(*) AS count FROM payments WHERE institute_id = ? AND receipt_no IS NOT NULL`).get(instituteId).count + 1
  return `R-${colomboDate().slice(0, 4)}-${String(count).padStart(5, '0')}`
}

function createInvoice({ instituteId, studentUserId, enrollmentId, batchId, type, label, period, amount, discount = 0, status = 'active', dueOn }) {
  const invoiceId = id()
  db.prepare(`INSERT INTO invoices
    (id, institute_id, student_user_id, enrollment_id, batch_id, type, label, period, amount_lkr, discount_lkr, due_on, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    invoiceId, instituteId, studentUserId, enrollmentId, batchId, type, label, period, amount, discount, dueOn || colomboDate(), status, new Date().toISOString(),
  )
  return invoiceId
}

function slugify(name) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  return slug || 'institute'
}

function uniqueSlug(base) {
  let slug = base
  let n = 2
  while (db.prepare('SELECT 1 FROM institutes WHERE slug = ?').get(slug)) {
    slug = `${base}-${n}`
    n += 1
  }
  return slug
}

app.get('/api/health', (_req, res) => send(res, { service: 'nexusclass', timeZone: 'Asia/Colombo' }))

app.get('/api/auth/demo', (_req, res) => send(res, [
  { role: 'owner', label: 'Admin', name: 'Nimal Perera', identifier: 'nimal@aurora.lk', institute: 'Aurora Tuition' },
  { role: 'teacher', label: 'Teacher', name: 'Kavindi Silva', identifier: 'kavindi@aurora.lk', institute: 'Aurora Tuition' },
  { role: 'student', label: 'Student', name: 'Amaya Jayawardena', identifier: 'amaya@aurora.lk', institute: 'Aurora Tuition' },
  { role: 'parent', label: 'Parent', name: 'Sandun Jayawardena', identifier: 'sandun@aurora.lk', institute: 'Aurora Tuition' },
  { role: 'cashier', label: 'Cashier', name: 'Dilini Fernando', identifier: 'dilini@aurora.lk', institute: 'Aurora Tuition' },
  { role: 'owner', label: 'Other institute', name: 'Chamara Gunasekara', identifier: 'owner@hilltop.lk', institute: 'Hilltop Classes' },
]))

app.post('/api/auth/login', wrap(async (req, res) => {
  const identifier = String(req.body.identifier || '').trim()
  const password = String(req.body.password || '')
  const expected = req.body.role ? String(req.body.role) : ''
  if (!identifier || !password) return fail(res, 400, 'Enter your email, username, or phone and your password')
  // The seeded demo is intentionally student-only. Staff/parent access must use
  // credentials issued by the institute rather than the public demo password.
  const studentDemo = identifier.toLowerCase() === 'amaya@aurora.lk' && password === 'Nexus@2026'
  const restrictedDemo = ['nimal@aurora.lk', 'kavindi@aurora.lk', 'sandun@aurora.lk', 'dilini@aurora.lk'].includes(identifier.toLowerCase()) && password === 'Nexus@2026'
  if (restrictedDemo || (studentDemo && expected && expected !== 'student')) return fail(res, 403, 'Demo access is available for students only. Use your institute credentials for this role.')
  if (!rateLimit(identifier.toLowerCase())) return fail(res, 429, 'Too many sign-in attempts. Wait a few minutes.')
  const phone = normalizePhone(identifier)
  const user = db.prepare(`SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ? OR phone = ?`).get(identifier.toLowerCase(), identifier.toLowerCase(), phone || identifier)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return fail(res, 401, 'Those sign-in details do not match an account')
  if (user.status === 'pending') return fail(res, 403, 'This teacher account is waiting for institute approval')
  if (user.status !== 'active') return fail(res, 403, 'This account is disabled')
  if (expected && expected !== user.role) {
    return fail(res, 403, `This account is a ${user.role} account. Choose that sign-in type.`)
  }
  send(res, { token: sign(user), user: me(user) })
}))

app.post('/api/auth/register', wrap(async (req, res) => {
  const body = req.body || {}
  const account = body.account === 'teacher' || body.account === 'institute' ? body.account : 'student'
  const name = String(body.name || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  const phone = normalizePhone(body.phone)
  if (name.length < 3) return fail(res, 400, 'Enter the full name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Enter a valid email address')
  if (!phone) return fail(res, 400, 'Enter a Sri Lankan phone number, for example 077 123 4567')
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return fail(res, 400, 'Use a password with at least 8 characters, including a letter and a number')
  }
  const username = String(body.username || email.split('@')[0]).toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 32)
  if (username.length < 3) return fail(res, 400, 'Choose a username with at least 3 letters or numbers')
  if (db.prepare('SELECT 1 FROM users WHERE lower(email) = ? OR phone = ? OR lower(username) = ?').get(email, phone, username)) {
    return fail(res, 409, 'An account with this email, phone, or username already exists')
  }

  const userId = id()
  const hash = bcrypt.hashSync(password, 10)
  const now = new Date().toISOString()
  let instituteId = ''
  let role = 'student'
  let status = 'active'

  db.exec('BEGIN')
  try {
    if (account === 'institute') {
      const instituteName = String(body.instituteName || '').trim()
      if (instituteName.length < 2) throw Object.assign(new Error('Enter the institute or class name'), { status: 400 })
      instituteId = id()
      const slug = uniqueSlug(slugify(instituteName))
      db.prepare(`INSERT INTO institutes (id, name, slug, phone, email, address, city, receipt_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
        instituteId, instituteName, slug, phone, email, String(body.address || '').trim(), String(body.city || '').trim(), 'Thank you.',
      )
      const branchId = id()
      db.prepare(`INSERT INTO branches (id, institute_id, name, code, address, phone) VALUES (?, ?, 'Main', 'MAIN', ?, ?)`).run(branchId, instituteId, String(body.address || '').trim(), phone)
      const year = colomboDate().slice(0, 4)
      db.prepare(`INSERT INTO academic_years (id, institute_id, name, starts_on, ends_on, is_active) VALUES (?, ?, ?, ?, ?, 1)`).run(
        id(), instituteId, year, `${year}-01-01`, `${year}-12-31`,
      )
      role = 'owner'
    } else {
      const institute = db.prepare('SELECT * FROM institutes WHERE lower(slug) = ?').get(String(body.instituteCode || '').trim().toLowerCase())
      if (!institute) throw Object.assign(new Error('No institute uses that code'), { status: 400 })
      instituteId = institute.id
      if (account === 'teacher') {
        role = 'teacher'
        status = 'pending'
      } else {
        const grade = String(body.grade || '').trim()
        if (!grade) throw Object.assign(new Error('Select the grade or exam year'), { status: 400 })
        const stream = body.stream ? String(body.stream) : null
        if (stream && !STREAMS.includes(stream)) throw Object.assign(new Error('Choose a valid A/L stream'), { status: 400 })
        const medium = MEDIUMS.includes(body.medium) ? body.medium : 'en'
        const branch = db.prepare('SELECT * FROM branches WHERE institute_id = ? ORDER BY name LIMIT 1').get(instituteId)
        db.prepare(`INSERT INTO students
          (user_id, institute_id, student_code, school, grade, stream, medium, guardian_name, guardian_phone, branch_id, registered_on)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
          userId, instituteId, nextStudentCode(instituteId, branch?.code || 'MAIN'),
          String(body.school || '').trim(), grade, stream, medium,
          String(body.guardianName || '').trim(), normalizePhone(body.guardianPhone),
          branch?.id || null, colomboDate(),
        )
      }
    }
    db.prepare(`INSERT INTO users (id, institute_id, role, name, username, email, phone, password_hash, language, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en', ?, ?)`).run(userId, instituteId, role, name, username, email, phone, hash, status, now)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    if (error.status) return fail(res, error.status, error.message)
    if (String(error.message).includes('UNIQUE')) return fail(res, 409, 'An account with these details already exists')
    throw error
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId)
  if (status === 'pending') {
    return send(res, { pending: true, message: 'Your teacher account was sent to the institute owner for approval. You can sign in after it is approved.' })
  }
  send(res, { token: sign(user), user: me(user) })
}))

app.post('/api/auth/forgot', wrap(async (req, res) => {
  const identifier = String(req.body.identifier || '').trim()
  const phone = normalizePhone(identifier)
  const user = db.prepare(`SELECT * FROM users WHERE lower(email) = ? OR lower(username) = ? OR phone = ?`).get(identifier.toLowerCase(), identifier.toLowerCase(), phone || identifier)
  if (!user) {
    return send(res, { delivery: 'not_configured', message: 'If an account matches, a reset code is shown here because email delivery is not configured.' })
  }
  const token = crypto.randomBytes(18).toString('hex')
  db.prepare(`INSERT INTO password_resets (id, user_id, token_hash, expires_at, used) VALUES (?, ?, ?, ?, 0)`).run(
    id(), user.id, crypto.createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 30 * 60 * 1000).toISOString(),
  )
  send(res, {
    delivery: 'not_configured',
    resetToken: token,
    message: 'Email delivery is not configured, so no email was sent. Use this one-time reset code within 30 minutes.',
  })
}))

app.post('/api/auth/reset', wrap(async (req, res) => {
  const token = String(req.body.token || '')
  const password = String(req.body.password || '')
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return fail(res, 400, 'Use a password with at least 8 characters, including a letter and a number')
  }
  const hash = crypto.createHash('sha256').update(token).digest('hex')
  const row = db.prepare(`SELECT * FROM password_resets WHERE token_hash = ? AND used = 0`).get(hash)
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return fail(res, 400, 'This reset code is invalid or expired')
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), row.user_id)
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(row.id)
  send(res, { message: 'Password updated. Sign in with the new password.' })
}))

app.get('/api/auth/me', auth, (req, res) => send(res, me(req.user)))

app.patch('/api/auth/me', auth, wrap(async (req, res) => {
  const name = String(req.body.name || req.user.name).trim()
  const language = ['en', 'si', 'ta'].includes(req.body.language) ? req.body.language : req.user.language
  const phone = req.body.phone ? normalizePhone(req.body.phone) : req.user.phone
  if (req.body.phone && !phone) return fail(res, 400, 'Enter a valid Sri Lankan phone number')
  if (phone !== req.user.phone && db.prepare('SELECT 1 FROM users WHERE phone = ? AND id != ?').get(phone, req.user.id)) {
    return fail(res, 409, 'Another account already uses this phone number')
  }
  db.prepare('UPDATE users SET name = ?, language = ?, phone = ? WHERE id = ?').run(name, language, phone, req.user.id)
  send(res, me(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)))
}))

app.post('/api/auth/password', auth, wrap(async (req, res) => {
  const next = String(req.body.next || '')
  if (!bcrypt.compareSync(String(req.body.current || ''), req.user.password_hash)) return fail(res, 400, 'Current password is incorrect')
  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return fail(res, 400, 'Use a password with at least 8 characters, including a letter and a number')
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(next, 10), req.user.id)
  send(res, { message: 'Password updated' })
}))

app.post('/api/auth/photo', auth, upload.single('file'), wrap(async (req, res) => {
  if (!req.file || !req.file.mimetype.startsWith('image/')) {
    if (req.file) fs.unlinkSync(req.file.path)
    return fail(res, 400, 'Upload a JPG, PNG, or WebP photo')
  }
  db.prepare('UPDATE users SET photo = ? WHERE id = ?').run(req.file.filename, req.user.id)
  send(res, me(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)))
}))

app.get('/api/media/:name', auth, (req, res) => {
  const name = path.basename(req.params.name)
  const photo = db.prepare('SELECT 1 FROM users WHERE photo = ? AND institute_id = ?').get(name, req.user.institute_id)
  const payment = db.prepare('SELECT student_user_id FROM payments WHERE receipt_path = ? AND institute_id = ?').get(name, req.user.institute_id)
  const submission = db.prepare('SELECT student_user_id, material_id FROM submissions WHERE stored_name = ? AND institute_id = ?').get(name, req.user.institute_id)
  const allowed = photo
    || (payment && (canSeeStudent(req.user, payment.student_user_id) || ['owner', 'cashier'].includes(req.user.role)))
    || (submission && (submission.student_user_id === req.user.id || req.user.role === 'owner' || req.user.role === 'teacher'))
  if (!allowed) return fail(res, 404, 'File not found')
  const full = path.resolve(uploadDir, name)
  if (!full.startsWith(path.resolve(uploadDir)) || !fs.existsSync(full)) return fail(res, 404, 'File not found')
  res.sendFile(full)
})

app.get('/api/institute', auth, (req, res) => {
  const institute = camel(db.prepare('SELECT * FROM institutes WHERE id = ?').get(req.user.institute_id))
  const branches = db.prepare('SELECT * FROM branches WHERE institute_id = ? ORDER BY name').all(req.user.institute_id).map(camel)
  const years = db.prepare('SELECT * FROM academic_years WHERE institute_id = ? ORDER BY name DESC').all(req.user.institute_id).map(camel)
  const subjects = db.prepare('SELECT * FROM subjects WHERE institute_id = ? ORDER BY level, name').all(req.user.institute_id).map(camel)
  send(res, { institute, branches, years, subjects })
})

app.patch('/api/institute', auth, allow('owner'), (req, res) => {
  const current = db.prepare('SELECT * FROM institutes WHERE id = ?').get(req.user.institute_id)
  const phone = req.body.phone ? normalizePhone(req.body.phone) : current.phone
  if (req.body.phone && !phone) return fail(res, 400, 'Enter a valid Sri Lankan phone number')
  db.prepare(`UPDATE institutes SET name = ?, phone = ?, email = ?, address = ?, city = ?, receipt_note = ? WHERE id = ?`).run(
    String(req.body.name || current.name).trim(),
    phone,
    String(req.body.email ?? current.email).trim(),
    String(req.body.address ?? current.address).trim(),
    String(req.body.city ?? current.city).trim(),
    String(req.body.receiptNote ?? current.receipt_note).trim(),
    req.user.institute_id,
  )
  send(res, camel(db.prepare('SELECT * FROM institutes WHERE id = ?').get(req.user.institute_id)))
})

app.post('/api/branches', auth, allow('owner'), (req, res) => {
  const name = String(req.body.name || '').trim()
  const code = String(req.body.code || name.slice(0, 3)).trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
  if (name.length < 2 || code.length < 2) return fail(res, 400, 'Enter a branch name and a short code')
  const branchId = id()
  db.prepare(`INSERT INTO branches (id, institute_id, name, code, address, phone) VALUES (?, ?, ?, ?, ?, ?)`).run(
    branchId, req.user.institute_id, name, code, String(req.body.address || '').trim(), normalizePhone(req.body.phone),
  )
  send(res, camel(db.prepare('SELECT * FROM branches WHERE id = ?').get(branchId)), 201)
})

app.patch('/api/branches/:id', auth, allow('owner'), (req, res) => {
  const row = db.prepare('SELECT * FROM branches WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row) return fail(res, 404, 'Branch not found')
  db.prepare('UPDATE branches SET name = ?, address = ?, phone = ? WHERE id = ?').run(
    String(req.body.name || row.name).trim(),
    String(req.body.address ?? row.address).trim(),
    req.body.phone ? normalizePhone(req.body.phone) : row.phone,
    row.id,
  )
  send(res, camel(db.prepare('SELECT * FROM branches WHERE id = ?').get(row.id)))
})

app.post('/api/years', auth, allow('owner'), (req, res) => {
  const name = String(req.body.name || '').trim()
  if (!name) return fail(res, 400, 'Enter the academic year')
  const yearId = id()
  if (req.body.isActive) db.prepare('UPDATE academic_years SET is_active = 0 WHERE institute_id = ?').run(req.user.institute_id)
  db.prepare(`INSERT INTO academic_years (id, institute_id, name, starts_on, ends_on, is_active) VALUES (?, ?, ?, ?, ?, ?)`).run(
    yearId, req.user.institute_id, name, req.body.startsOn || null, req.body.endsOn || null, req.body.isActive ? 1 : 0,
  )
  send(res, camel(db.prepare('SELECT * FROM academic_years WHERE id = ?').get(yearId)), 201)
})

app.patch('/api/years/:id', auth, allow('owner'), (req, res) => {
  const row = db.prepare('SELECT * FROM academic_years WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row) return fail(res, 404, 'Academic year not found')
  if (req.body.isActive) db.prepare('UPDATE academic_years SET is_active = 0 WHERE institute_id = ?').run(req.user.institute_id)
  db.prepare('UPDATE academic_years SET name = ?, is_active = ? WHERE id = ?').run(
    String(req.body.name || row.name).trim(), req.body.isActive ? 1 : 0, row.id,
  )
  send(res, camel(db.prepare('SELECT * FROM academic_years WHERE id = ?').get(row.id)))
})

app.post('/api/subjects', auth, allow('owner'), (req, res) => {
  const name = String(req.body.name || '').trim()
  const level = String(req.body.level || '')
  const stream = req.body.stream ? String(req.body.stream) : null
  if (!name || !LEVELS.includes(level)) return fail(res, 400, 'Enter a subject and a valid level')
  if (level === 'AL' && !STREAMS.includes(stream)) return fail(res, 400, 'Choose an A/L stream')
  const subjectId = id()
  db.prepare('INSERT INTO subjects (id, institute_id, name, level, stream) VALUES (?, ?, ?, ?, ?)').run(
    subjectId, req.user.institute_id, name, level, level === 'AL' ? stream : null,
  )
  send(res, camel(db.prepare('SELECT * FROM subjects WHERE id = ?').get(subjectId)), 201)
})

app.delete('/api/subjects/:id', auth, allow('owner'), (req, res) => {
  const used = db.prepare('SELECT 1 FROM classes WHERE subject_id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (used) return fail(res, 409, 'This subject is used by a class')
  const result = db.prepare('DELETE FROM subjects WHERE id = ? AND institute_id = ?').run(req.params.id, req.user.institute_id)
  if (!result.changes) return fail(res, 404, 'Subject not found')
  send(res, { deleted: true })
})

function listStaff(instituteId) {
  return db.prepare(`SELECT * FROM users WHERE institute_id = ? AND role IN ('teacher', 'cashier', 'owner') ORDER BY role, name`).all(instituteId).map(publicUser)
}

app.get('/api/staff', auth, allow('owner'), (req, res) => send(res, listStaff(req.user.institute_id)))

app.post('/api/staff', auth, allow('owner'), wrap(async (req, res) => {
  const role = req.body.role === 'cashier' ? 'cashier' : 'teacher'
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = normalizePhone(req.body.phone)
  const password = String(req.body.password || '')
  if (name.length < 3 || !email || !phone) return fail(res, 400, 'Enter a name, email, and Sri Lankan phone number')
  if (password.length < 8) return fail(res, 400, 'Set a temporary password of at least 8 characters')
  const username = email.split('@')[0].replace(/[^a-z0-9._-]/g, '').slice(0, 32)
  try {
    db.prepare(`INSERT INTO users (id, institute_id, role, name, username, email, phone, password_hash, language, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en', 'active', ?)`).run(id(), req.user.institute_id, role, name, username, email, phone, bcrypt.hashSync(password, 10), new Date().toISOString())
  } catch {
    return fail(res, 409, 'Email, phone, or username is already in use')
  }
  send(res, listStaff(req.user.institute_id), 201)
}))

app.patch('/api/staff/:id', auth, allow('owner'), (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row || row.role === 'student' || row.role === 'parent') return fail(res, 404, 'Staff member not found')
  if (row.id === req.user.id && req.body.status === 'disabled') return fail(res, 400, 'You cannot disable your own account')
  const status = ['active', 'disabled', 'pending'].includes(req.body.status) ? req.body.status : row.status
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, row.id)
  send(res, publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(row.id)))
})

function presentClass(row) {
  const subject = camel(db.prepare('SELECT * FROM subjects WHERE id = ?').get(row.subject_id))
  const teacher = publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(row.teacher_id))
  const branch = camel(db.prepare('SELECT * FROM branches WHERE id = ?').get(row.branch_id))
  const year = camel(db.prepare('SELECT * FROM academic_years WHERE id = ?').get(row.academic_year_id))
  const batches = db.prepare('SELECT * FROM batches WHERE class_id = ? ORDER BY day, start_time').all(row.id).map((batch) => ({
    ...camel(batch),
    enrolled: db.prepare(`SELECT COUNT(*) AS count FROM enrollments WHERE batch_id = ? AND status = 'active'`).get(batch.id).count,
  }))
  return { ...camel(row), subject, teacher, branch, year, batches }
}

app.get('/api/classes', auth, (req, res) => {
  let rows
  if (req.user.role === 'teacher') {
    rows = db.prepare('SELECT * FROM classes WHERE institute_id = ? AND teacher_id = ? ORDER BY name').all(req.user.institute_id, req.user.id)
  } else if (req.user.role === 'student' || req.user.role === 'parent') {
    const ids = studentIds(req.user)
    if (!ids.length) return send(res, [])
    rows = db.prepare(`SELECT DISTINCT c.* FROM classes c
      JOIN batches b ON b.class_id = c.id
      JOIN enrollments e ON e.batch_id = b.id AND e.status = 'active'
      WHERE c.institute_id = ? AND e.student_user_id IN (${ids.map(() => '?').join(',')})
      ORDER BY c.name`).all(req.user.institute_id, ...ids)
  } else {
    rows = db.prepare('SELECT * FROM classes WHERE institute_id = ? ORDER BY name').all(req.user.institute_id)
  }
  send(res, rows.map(presentClass))
})

app.post('/api/classes', auth, allow('owner', 'teacher'), (req, res) => {
  const body = req.body || {}
  const subject = db.prepare('SELECT * FROM subjects WHERE id = ? AND institute_id = ?').get(body.subjectId, req.user.institute_id)
  const year = db.prepare('SELECT * FROM academic_years WHERE id = ? AND institute_id = ?').get(body.academicYearId, req.user.institute_id)
  const branch = db.prepare('SELECT * FROM branches WHERE id = ? AND institute_id = ?').get(body.branchId, req.user.institute_id)
  const teacherId = req.user.role === 'teacher' ? req.user.id : body.teacherId
  const teacher = db.prepare(`SELECT * FROM users WHERE id = ? AND institute_id = ? AND role = 'teacher' AND status = 'active'`).get(teacherId, req.user.institute_id)
  const monthly = money(body.monthlyFee)
  const registration = money(body.registrationFee)
  const capacity = money(body.capacity)
  if (!subject || !year || !branch || !teacher) return fail(res, 400, 'Choose a subject, academic year, branch, and teacher from your institute')
  if (!String(body.name || '').trim()) return fail(res, 400, 'Enter the class name')
  if (!MEDIUMS.includes(body.medium) || !KINDS.includes(body.kind) || !MODES.includes(body.mode)) return fail(res, 400, 'Choose a medium, class kind, and delivery mode')
  if (monthly === null || registration === null || !capacity) return fail(res, 400, 'Enter fees and a class capacity')
  const stream = subject.level === 'AL' ? subject.stream : null
  const classId = id()
  db.prepare(`INSERT INTO classes
    (id, institute_id, subject_id, name, level, stream, medium, kind, mode, teacher_id, academic_year_id, branch_id, monthly_fee, registration_fee, capacity)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    classId, req.user.institute_id, subject.id, String(body.name).trim(), subject.level, stream, body.medium, body.kind, body.mode,
    teacher.id, year.id, branch.id, monthly, registration, capacity,
  )
  send(res, presentClass(db.prepare('SELECT * FROM classes WHERE id = ?').get(classId)), 201)
})

app.post('/api/batches', auth, allow('owner', 'teacher'), (req, res) => {
  const course = db.prepare('SELECT * FROM classes WHERE id = ? AND institute_id = ?').get(req.body.classId, req.user.institute_id)
  if (!course) return fail(res, 404, 'Class not found')
  if (req.user.role === 'teacher' && course.teacher_id !== req.user.id) return fail(res, 403, 'You can add batches only to your classes')
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  if (!days.includes(req.body.day) || !/^\d{2}:\d{2}$/.test(req.body.startTime || '') || !/^\d{2}:\d{2}$/.test(req.body.endTime || '')) {
    return fail(res, 400, 'Choose a day and a start and end time')
  }
  if (!String(req.body.name || '').trim()) return fail(res, 400, 'Enter a batch name')
  const batchId = id()
  db.prepare(`INSERT INTO batches (id, class_id, institute_id, name, day, start_time, end_time, hall, teacher_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    batchId, course.id, req.user.institute_id, String(req.body.name).trim(), req.body.day, req.body.startTime, req.body.endTime,
    String(req.body.hall || '').trim(), course.teacher_id,
  )
  send(res, camel(db.prepare('SELECT * FROM batches WHERE id = ?').get(batchId)), 201)
})

app.get('/api/batches/:id/students', auth, (req, res) => {
  const batch = db.prepare('SELECT * FROM batches WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!batch) return fail(res, 404, 'Batch not found')
  if (req.user.role === 'teacher' && ownsBatch(req.user, batch.id) === false) return fail(res, 403, 'This is not your batch')
  if (req.user.role === 'student' || req.user.role === 'parent') return fail(res, 403, 'Student lists are for the class staff')
  const rows = db.prepare(`SELECT e.*, u.name FROM enrollments e JOIN users u ON u.id = e.student_user_id
    WHERE e.batch_id = ? AND e.status = 'active' ORDER BY u.name`).all(batch.id)
  send(res, rows.map((row) => ({ ...camel(row), student: presentStudent(row.student_user_id) })))
})

app.get('/api/students', auth, allow('owner', 'teacher', 'cashier'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase()
  const ids = studentIds(req.user)
  const params = [req.user.institute_id]
  let sql = `SELECT u.id FROM users u JOIN students s ON s.user_id = u.id WHERE s.institute_id = ?`
  if (ids) {
    if (!ids.length) return send(res, [])
    sql += ` AND u.id IN (${ids.map(() => '?').join(',')})`
    params.push(...ids)
  }
  if (q) {
    sql += ` AND (lower(u.name) LIKE ? OR lower(s.student_code) LIKE ? OR u.phone LIKE ? OR lower(u.email) LIKE ?)`
    const like = `%${q}%`
    params.push(like, like, `%${q.replace(/\s/g, '')}%`, like)
  }
  sql += ' ORDER BY u.name LIMIT 200'
  send(res, db.prepare(sql).all(...params).map((row) => presentStudent(row.id)))
})

app.get('/api/students/:id', auth, (req, res) => {
  if (!canSeeStudent(req.user, req.params.id)) return fail(res, 404, 'Student not found')
  const student = presentStudent(req.params.id)
  const enrollments = db.prepare(`SELECT e.*, b.name AS batch_name, b.day, b.start_time, b.end_time, b.hall, c.name AS class_name, c.monthly_fee
    FROM enrollments e JOIN batches b ON b.id = e.batch_id JOIN classes c ON c.id = b.class_id
    WHERE e.student_user_id = ? AND e.institute_id = ?`).all(req.params.id, req.user.institute_id).map(camel)
  const invoices = db.prepare('SELECT * FROM invoices WHERE student_user_id = ? AND institute_id = ? ORDER BY created_at DESC').all(req.params.id, req.user.institute_id).map(presentInvoice)
  const attendance = attendanceFor(req.user.institute_id, [req.params.id])
  const results = resultsFor(req.user.institute_id, [req.params.id])
  send(res, { student, enrollments, invoices, attendance, results })
})

app.get('/api/students/:id/qr', auth, wrap(async (req, res) => {
  if (!canSeeStudent(req.user, req.params.id)) return fail(res, 404, 'Student not found')
  const student = presentStudent(req.params.id)
  const payload = `NXATT|${student.studentCode}`
  const svg = await QRCode.toString(payload, { type: 'svg', margin: 1, color: { dark: '#10224d', light: '#ffffff' } })
  send(res, { code: student.studentCode, payload, svg })
}))

app.post('/api/students', auth, allow('owner', 'cashier'), wrap(async (req, res) => {
  const body = req.body || {}
  const name = String(body.name || '').trim()
  const email = String(body.email || '').trim().toLowerCase()
  const phone = normalizePhone(body.phone)
  const password = String(body.password || '')
  const branch = db.prepare('SELECT * FROM branches WHERE id = ? AND institute_id = ?').get(body.branchId, req.user.institute_id)
  if (name.length < 3 || !email || !phone || !branch) return fail(res, 400, 'Enter a name, email, Sri Lankan phone number, and branch')
  if (password.length < 8) return fail(res, 400, 'Set a password of at least 8 characters')
  const stream = body.stream ? String(body.stream) : null
  if (stream && !STREAMS.includes(stream)) return fail(res, 400, 'Choose a valid A/L stream')
  const userId = id()
  let parentId = null
  db.exec('BEGIN')
  try {
    if (body.parent?.name && body.parent?.phone) {
      const parentPhone = normalizePhone(body.parent.phone)
      if (!parentPhone) throw Object.assign(new Error('Enter a valid guardian phone number'), { status: 400 })
      const existing = db.prepare('SELECT * FROM users WHERE phone = ? OR lower(email) = ?').get(parentPhone, String(body.parent.email || '').trim().toLowerCase())
      if (existing) {
        if (existing.institute_id !== req.user.institute_id || existing.role !== 'parent') {
          throw Object.assign(new Error('The guardian phone or email belongs to another account'), { status: 409 })
        }
        parentId = existing.id
      } else if (body.parent.password && body.parent.email) {
        parentId = id()
        db.prepare(`INSERT INTO users (id, institute_id, role, name, username, email, phone, password_hash, language, status, created_at)
          VALUES (?, ?, 'parent', ?, ?, ?, ?, ?, 'en', 'active', ?)`).run(
          parentId, req.user.institute_id, String(body.parent.name).trim(),
          String(body.parent.email).split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 24) || `parent${Date.now()}`,
          String(body.parent.email).trim().toLowerCase(), parentPhone, bcrypt.hashSync(String(body.parent.password), 10), new Date().toISOString(),
        )
      }
    }
    const username = email.split('@')[0].replace(/[^a-z0-9._-]/g, '').slice(0, 28)
    db.prepare(`INSERT INTO users (id, institute_id, role, name, username, email, phone, password_hash, language, status, created_at)
      VALUES (?, ?, 'student', ?, ?, ?, ?, ?, 'en', 'active', ?)`).run(
      userId, req.user.institute_id, name, username, email, phone, bcrypt.hashSync(password, 10), new Date().toISOString(),
    )
    db.prepare(`INSERT INTO students
      (user_id, institute_id, student_code, school, grade, stream, medium, guardian_name, guardian_phone, parent_user_id, branch_id, registered_on)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      userId, req.user.institute_id, nextStudentCode(req.user.institute_id, branch.code),
      String(body.school || '').trim(), String(body.grade || '').trim(), stream,
      MEDIUMS.includes(body.medium) ? body.medium : 'en',
      String(body.guardianName || body.parent?.name || '').trim(),
      normalizePhone(body.guardianPhone || body.parent?.phone),
      parentId, branch.id, colomboDate(),
    )
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    if (error.status) return fail(res, error.status, error.message)
    return fail(res, 409, 'Email, phone, or username is already in use')
  }
  send(res, presentStudent(userId), 201)
}))

app.patch('/api/students/:id', auth, allow('owner', 'cashier'), (req, res) => {
  if (!canSeeStudent(req.user, req.params.id)) return fail(res, 404, 'Student not found')
  const current = db.prepare('SELECT * FROM students WHERE user_id = ?').get(req.params.id)
  const stream = req.body.stream === '' ? null : (req.body.stream ?? current.stream)
  if (stream && !STREAMS.includes(stream)) return fail(res, 400, 'Choose a valid A/L stream')
  db.prepare(`UPDATE students SET school = ?, grade = ?, stream = ?, medium = ?, guardian_name = ?, guardian_phone = ? WHERE user_id = ?`).run(
    String(req.body.school ?? current.school).trim(),
    String(req.body.grade ?? current.grade).trim(),
    stream,
    MEDIUMS.includes(req.body.medium) ? req.body.medium : current.medium,
    String(req.body.guardianName ?? current.guardian_name).trim(),
    req.body.guardianPhone ? normalizePhone(req.body.guardianPhone) : current.guardian_phone,
    current.user_id,
  )
  if (req.body.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(String(req.body.name).trim(), current.user_id)
  send(res, presentStudent(current.user_id))
})

app.post('/api/enrollments', auth, allow('owner', 'teacher'), (req, res) => {
  const batch = ownsBatch(req.user, req.body.batchId)
  if (batch === false) return fail(res, 403, 'You cannot enrol students into this batch')
  if (!batch) return fail(res, 404, 'Batch not found')
  if (!canSeeStudent(req.user, req.body.studentUserId) && req.user.role === 'teacher') {
    const student = db.prepare('SELECT * FROM students WHERE user_id = ? AND institute_id = ?').get(req.body.studentUserId, req.user.institute_id)
    if (!student) return fail(res, 404, 'Student not found in your institute')
  }
  if (req.user.role === 'owner' && !db.prepare('SELECT 1 FROM students WHERE user_id = ? AND institute_id = ?').get(req.body.studentUserId, req.user.institute_id)) {
    return fail(res, 404, 'Student not found')
  }
  const course = classOf(batch)
  const count = db.prepare(`SELECT COUNT(*) AS count FROM enrollments WHERE batch_id = ? AND status = 'active'`).get(batch.id).count
  if (count >= course.capacity) return fail(res, 409, 'This batch is at capacity')
  const existing = db.prepare('SELECT * FROM enrollments WHERE student_user_id = ? AND batch_id = ?').get(req.body.studentUserId, batch.id)
  if (existing && existing.status === 'active') return fail(res, 409, 'This student is already in the batch')
  const scholarship = req.body.scholarship ? 1 : 0
  const discount = money(req.body.discountLkr ?? 0)
  if (discount === null || discount > course.monthly_fee) return fail(res, 400, 'Discount cannot be higher than the monthly fee')
  const enrollmentId = existing?.id || id()
  const month = colomboDate().slice(0, 7)
  db.exec('BEGIN')
  try {
    if (existing) {
      db.prepare(`UPDATE enrollments SET status = 'active', scholarship = ?, discount_lkr = ? WHERE id = ?`).run(scholarship, discount, enrollmentId)
    } else {
      db.prepare(`INSERT INTO enrollments (id, institute_id, student_user_id, batch_id, status, discount_lkr, scholarship, enrolled_on)
        VALUES (?, ?, ?, ?, 'active', ?, ?, ?)`).run(enrollmentId, req.user.institute_id, req.body.studentUserId, batch.id, discount, scholarship, colomboDate())
    }
    if (course.registration_fee > 0) {
      createInvoice({
        instituteId: req.user.institute_id, studentUserId: req.body.studentUserId, enrollmentId, batchId: batch.id,
        type: 'registration', label: `Registration — ${course.name}`, amount: course.registration_fee,
        status: scholarship ? 'exempt' : 'active',
      })
    }
    if (course.monthly_fee > 0) {
      createInvoice({
        instituteId: req.user.institute_id, studentUserId: req.body.studentUserId, enrollmentId, batchId: batch.id,
        type: 'monthly', label: `Monthly fee ${month}${scholarship ? ' — scholarship' : ''}`, period: month,
        amount: course.monthly_fee, discount, status: scholarship ? 'exempt' : 'active',
      })
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  send(res, { enrolled: true }, 201)
})

app.patch('/api/enrollments/:id', auth, allow('owner', 'teacher'), (req, res) => {
  const row = db.prepare('SELECT * FROM enrollments WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row) return fail(res, 404, 'Enrolment not found')
  if (req.user.role === 'teacher' && ownsBatch(req.user, row.batch_id) === false) return fail(res, 403, 'This is not your class')
  const scholarship = req.body.scholarship === undefined ? row.scholarship : (req.body.scholarship ? 1 : 0)
  const status = ['active', 'left'].includes(req.body.status) ? req.body.status : row.status
  db.prepare('UPDATE enrollments SET scholarship = ?, status = ? WHERE id = ?').run(scholarship, status, row.id)
  if (scholarship) {
    db.prepare(`UPDATE invoices SET status = 'exempt' WHERE enrollment_id = ? AND status = 'active' AND type = 'monthly'`).run(row.id)
  }
  send(res, camel(db.prepare('SELECT * FROM enrollments WHERE id = ?').get(row.id)))
})

function visibleInvoices(user, studentId) {
  const params = [user.institute_id]
  let sql = 'SELECT * FROM invoices WHERE institute_id = ?'
  if (studentId) {
    if (!canSeeStudent(user, studentId)) return []
    sql += ' AND student_user_id = ?'
    params.push(studentId)
  } else {
    const ids = studentIds(user)
    if (ids) {
      if (!ids.length) return []
      sql += ` AND student_user_id IN (${ids.map(() => '?').join(',')})`
      params.push(...ids)
    }
  }
  if (user.role === 'teacher') {
    sql += ` AND batch_id IN (SELECT b.id FROM batches b JOIN classes c ON c.id = b.class_id WHERE c.teacher_id = ? OR b.teacher_id = ?)`
    params.push(user.id, user.id)
  }
  sql += ' ORDER BY created_at DESC LIMIT 300'
  return db.prepare(sql).all(...params).map(presentInvoice)
}

app.get('/api/invoices', auth, (req, res) => send(res, visibleInvoices(req.user, req.query.studentId ? String(req.query.studentId) : '')))

app.post('/api/invoices', auth, allow('owner', 'cashier', 'teacher'), (req, res) => {
  const batch = db.prepare('SELECT * FROM batches WHERE id = ? AND institute_id = ?').get(req.body.batchId, req.user.institute_id)
  if (!batch) return fail(res, 404, 'Batch not found')
  if (req.user.role === 'teacher' && ownsBatch(req.user, batch.id) === false) return fail(res, 403, 'This is not your class')
  if (!canSeeStudent(req.user, req.body.studentUserId) && req.user.role !== 'owner' && req.user.role !== 'cashier') {
    return fail(res, 404, 'Student not found')
  }
  if (!db.prepare('SELECT 1 FROM students WHERE user_id = ? AND institute_id = ?').get(req.body.studentUserId, req.user.institute_id)) {
    return fail(res, 404, 'Student not found')
  }
  const amount = money(req.body.amountLkr)
  const types = ['monthly', 'registration', 'tute', 'exam']
  if (!types.includes(req.body.type) || amount === null || amount === 0) return fail(res, 400, 'Choose a fee type and an amount in rupees')
  const invoiceId = createInvoice({
    instituteId: req.user.institute_id,
    studentUserId: req.body.studentUserId,
    batchId: batch.id,
    type: req.body.type,
    label: String(req.body.label || req.body.type).trim(),
    period: req.body.period || colomboDate().slice(0, 7),
    amount,
    discount: money(req.body.discountLkr ?? 0) || 0,
  })
  send(res, presentInvoice(db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId)), 201)
})

app.post('/api/invoices/generate-month', auth, allow('owner', 'cashier'), (req, res) => {
  const period = /^\d{4}-\d{2}$/.test(req.body.period || '') ? req.body.period : colomboDate().slice(0, 7)
  const rows = db.prepare(`SELECT e.*, c.monthly_fee, c.name FROM enrollments e
    JOIN batches b ON b.id = e.batch_id JOIN classes c ON c.id = b.class_id
    WHERE e.institute_id = ? AND e.status = 'active'`).all(req.user.institute_id)
  let created = 0
  for (const row of rows) {
    const exists = db.prepare(`SELECT 1 FROM invoices WHERE enrollment_id = ? AND type = 'monthly' AND period = ?`).get(row.id, period)
    if (exists || !row.monthly_fee) continue
    createInvoice({
      instituteId: req.user.institute_id, studentUserId: row.student_user_id, enrollmentId: row.id, batchId: row.batch_id,
      type: 'monthly', label: `Monthly fee ${period}${row.scholarship ? ' — scholarship' : ''}`, period,
      amount: row.monthly_fee, discount: row.discount_lkr, status: row.scholarship ? 'exempt' : 'active',
    })
    created += 1
  }
  send(res, { created, period })
})

function presentPayment(row) {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(row.invoice_id)
  return { ...camel(row), invoice: invoice ? presentInvoice(invoice) : null, student: presentStudent(row.student_user_id) }
}

app.get('/api/payments', auth, (req, res) => {
  const params = [req.user.institute_id]
  let sql = 'SELECT * FROM payments WHERE institute_id = ?'
  const ids = studentIds(req.user)
  if (ids) {
    if (!ids.length) return send(res, [])
    sql += ` AND student_user_id IN (${ids.map(() => '?').join(',')})`
    params.push(...ids)
  }
  if (req.query.status) {
    sql += ' AND status = ?'
    params.push(String(req.query.status))
  }
  sql += ' ORDER BY created_at DESC LIMIT 300'
  let rows = db.prepare(sql).all(...params)
  if (req.user.role === 'teacher') {
    const allowed = new Set(visibleInvoices(req.user).map((invoice) => invoice.id))
    rows = rows.filter((row) => allowed.has(row.invoice_id))
  }
  send(res, rows.map(presentPayment))
})

app.post('/api/payments', auth, (req, res) => {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ? AND institute_id = ?').get(req.body.invoiceId, req.user.institute_id)
  if (!invoice) return fail(res, 404, 'Invoice not found')
  if (!canSeeStudent(req.user, invoice.student_user_id)) return fail(res, 403, 'You cannot pay this invoice')
  if (req.user.role === 'teacher') return fail(res, 403, 'Teachers can view class fees. The cashier records payments.')
  const view = presentInvoice(invoice)
  if (view.state === 'exempt' || view.state === 'cancelled' || view.state === 'paid') return fail(res, 400, 'This invoice does not accept a payment')
  const amount = money(req.body.amountLkr)
  if (!amount) return fail(res, 400, 'Enter the amount in rupees')
  const room = view.balance - view.pending
  if (amount > room) return fail(res, 400, `Only Rs. ${room.toLocaleString('en-LK')} can be submitted. Unverified transfers are still outstanding.`)
  const method = req.body.method === 'cash' ? 'cash' : 'bank_transfer'
  if (method === 'cash' && !['owner', 'cashier'].includes(req.user.role)) return fail(res, 403, 'Cash is recorded by the cashier after it is received')
  const paymentId = id()
  const verified = method === 'cash'
  db.prepare(`INSERT INTO payments
    (id, institute_id, invoice_id, student_user_id, amount_lkr, method, status, reference, notes, submitted_by, verified_by, verified_at, receipt_no, paid_on, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    paymentId, req.user.institute_id, invoice.id, invoice.student_user_id, amount, method,
    verified ? 'verified' : 'pending_verification',
    String(req.body.reference || '').trim() || null,
    String(req.body.notes || '').trim() || null,
    req.user.id,
    verified ? req.user.id : null,
    verified ? new Date().toISOString() : null,
    verified ? nextReceipt(req.user.institute_id) : null,
    verified ? colomboDate() : null,
    new Date().toISOString(),
  )
  if (!verified) {
    notify({
      instituteId: req.user.institute_id, userId: invoice.student_user_id,
      title: 'Transfer waiting for verification',
      body: `Rs. ${amount.toLocaleString('en-LK')} was submitted and is not marked paid until the cashier confirms it.`,
    })
  }
  send(res, presentPayment(db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId)), 201)
})

app.post('/api/payments/:id/receipt', auth, slipUpload.single('file'), (req, res) => {
  const row = db.prepare('SELECT * FROM payments WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row) return fail(res, 404, 'Payment not found')
  if (!canSeeStudent(req.user, row.student_user_id) && !['owner', 'cashier'].includes(req.user.role)) return fail(res, 403, 'You cannot attach a slip to this payment')
  if (row.method !== 'bank_transfer' || row.status !== 'pending_verification') {
    if (req.file) fs.unlinkSync(req.file.path)
    return fail(res, 400, 'A slip can be attached only to a bank transfer that is still waiting for verification')
  }
  if (!req.file) return fail(res, 400, 'Upload a PDF or photo of the bank slip, up to 8 MB')
  db.prepare('UPDATE payments SET receipt_path = ?, reference = COALESCE(?, reference) WHERE id = ?').run(
    req.file.filename, String(req.body.reference || '').trim() || null, row.id,
  )
  send(res, presentPayment(db.prepare('SELECT * FROM payments WHERE id = ?').get(row.id)))
})

app.post('/api/payments/:id/verify', auth, allow('owner', 'cashier'), (req, res) => {
  const row = db.prepare('SELECT * FROM payments WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row) return fail(res, 404, 'Payment not found')
  if (row.status !== 'pending_verification') return fail(res, 400, 'Only a payment waiting for verification can be confirmed')
  if (row.method === 'bank_transfer' && !row.receipt_path && !row.reference) {
    return fail(res, 400, 'Add the bank reference or the uploaded slip before confirming this transfer')
  }
  const view = presentInvoice(db.prepare('SELECT * FROM invoices WHERE id = ?').get(row.invoice_id))
  if (row.amount_lkr > view.balance) return fail(res, 400, 'This transfer is higher than the remaining balance')
  db.prepare(`UPDATE payments SET status = 'verified', verified_by = ?, verified_at = ?, receipt_no = ?, paid_on = ? WHERE id = ?`).run(
    req.user.id, new Date().toISOString(), nextReceipt(req.user.institute_id), colomboDate(), row.id,
  )
  notify({
    instituteId: req.user.institute_id, userId: row.student_user_id,
    title: 'Payment confirmed',
    body: `Rs. ${row.amount_lkr.toLocaleString('en-LK')} was confirmed. You can print the receipt.`,
  })
  send(res, presentPayment(db.prepare('SELECT * FROM payments WHERE id = ?').get(row.id)))
})

app.post('/api/payments/:id/reject', auth, allow('owner', 'cashier'), (req, res) => {
  const row = db.prepare('SELECT * FROM payments WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row || row.status !== 'pending_verification') return fail(res, 400, 'Only a waiting payment can be rejected')
  db.prepare(`UPDATE payments SET status = 'rejected', verified_by = ?, verified_at = ?, notes = ? WHERE id = ?`).run(
    req.user.id, new Date().toISOString(), String(req.body.notes || 'Rejected by cashier').trim(), row.id,
  )
  notify({
    instituteId: req.user.institute_id, userId: row.student_user_id,
    title: 'Transfer not confirmed',
    body: 'The bank transfer was not confirmed. The invoice is still outstanding.',
  })
  send(res, presentPayment(db.prepare('SELECT * FROM payments WHERE id = ?').get(row.id)))
})

app.get('/api/payments/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM payments WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!row || !canSeeStudent(req.user, row.student_user_id)) return fail(res, 404, 'Receipt not found')
  if (row.status !== 'verified') return fail(res, 409, 'A receipt is available after the payment is verified')
  const institute = camel(db.prepare('SELECT * FROM institutes WHERE id = ?').get(req.user.institute_id))
  send(res, { payment: presentPayment(row), institute })
})

app.post('/api/payments/gateway/payhere/start', auth, (req, res) => {
  if (!process.env.PAYHERE_MERCHANT_ID || !process.env.PAYHERE_SECRET) {
    return fail(res, 501, 'PayHere is not connected. Add the merchant id and secret when the institute has API access. No payment was created.')
  }
  return fail(res, 501, 'PayHere checkout is reserved for a verified merchant configuration.')
})

app.post('/api/payments/gateway/payhere/notify', (req, res) => {
  if (!process.env.PAYHERE_SECRET) return fail(res, 501, 'PayHere notifications are ignored until a merchant secret is configured')
  return fail(res, 501, 'PayHere signature verification is not enabled in this build')
})

function collectionRows(instituteId, from, to, teacherId) {
  const params = [instituteId, from, to]
  let sql = `SELECT p.* FROM payments p WHERE p.institute_id = ? AND p.status = 'verified' AND p.paid_on >= ? AND p.paid_on <= ?`
  if (teacherId) {
    sql += ` AND p.invoice_id IN (
      SELECT i.id FROM invoices i JOIN batches b ON b.id = i.batch_id JOIN classes c ON c.id = b.class_id
      WHERE c.teacher_id = ? OR b.teacher_id = ?)`
    params.push(teacherId, teacherId)
  }
  return db.prepare(sql).all(...params).map(presentPayment)
}

app.get('/api/reports/collections', auth, allow('owner', 'cashier', 'teacher'), (req, res) => {
  const from = String(req.query.from || colomboDate())
  const to = String(req.query.to || from)
  const teacherId = req.user.role === 'teacher' ? req.user.id : null
  const rows = collectionRows(req.user.institute_id, from, to, teacherId)
  const total = rows.reduce((sum, row) => sum + row.amountLkr, 0)
  send(res, { from, to, total, payments: rows })
})

function attendanceFor(instituteId, ids) {
  if (!ids.length) return []
  return db.prepare(`SELECT a.*, s.held_on, s.topic, b.name AS batch_name, c.name AS class_name
    FROM attendance a
    JOIN sessions s ON s.id = a.session_id
    JOIN batches b ON b.id = s.batch_id
    JOIN classes c ON c.id = b.class_id
    WHERE a.institute_id = ? AND a.student_user_id IN (${ids.map(() => '?').join(',')})
    ORDER BY s.held_on DESC`).all(instituteId, ...ids).map(camel)
}

function resultsFor(instituteId, ids) {
  if (!ids.length) return []
  return db.prepare(`SELECT m.student_user_id, m.marks, e.name AS exam_name, e.held_on, e.total_marks, e.id AS exam_id, c.name AS class_name
    FROM marks m JOIN exams e ON e.id = m.exam_id JOIN batches b ON b.id = e.batch_id JOIN classes c ON c.id = b.class_id
    WHERE e.institute_id = ? AND m.student_user_id IN (${ids.map(() => '?').join(',')})
    ORDER BY e.held_on DESC`).all(instituteId, ...ids).map((row) => {
    const rank = db.prepare(`SELECT COUNT(*) + 1 AS rank FROM marks WHERE exam_id = ? AND marks > ?`).get(row.exam_id, row.marks).rank
    const stats = db.prepare('SELECT AVG(marks) AS average, MAX(marks) AS highest, COUNT(*) AS sat FROM marks WHERE exam_id = ?').get(row.exam_id)
    return { ...camel(row), rank, average: Math.round(stats.average * 10) / 10, highest: stats.highest, sat: stats.sat }
  })
}

app.get('/api/attendance', auth, (req, res) => {
  const requested = req.query.studentId ? String(req.query.studentId) : ''
  if (requested && !canSeeStudent(req.user, requested)) return fail(res, 404, 'Student not found')
  const ids = requested ? [requested] : (studentIds(req.user) || db.prepare('SELECT user_id FROM students WHERE institute_id = ?').all(req.user.institute_id).map((row) => row.user_id))
  send(res, attendanceFor(req.user.institute_id, ids))
})

app.post('/api/sessions', auth, allow('owner', 'teacher'), (req, res) => {
  const batch = ownsBatch(req.user, req.body.batchId)
  if (batch === false) return fail(res, 403, 'You cannot mark this batch')
  if (!batch) return fail(res, 404, 'Batch not found')
  const heldOn = /^\d{4}-\d{2}-\d{2}$/.test(req.body.heldOn || '') ? req.body.heldOn : colomboDate()
  let session = db.prepare('SELECT * FROM sessions WHERE batch_id = ? AND held_on = ?').get(batch.id, heldOn)
  if (!session) {
    const sessionId = id()
    db.prepare('INSERT INTO sessions (id, institute_id, batch_id, held_on, topic, created_by) VALUES (?, ?, ?, ?, ?, ?)').run(
      sessionId, req.user.institute_id, batch.id, heldOn, String(req.body.topic || '').trim(), req.user.id,
    )
    session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId)
  }
  const roster = db.prepare(`SELECT e.student_user_id, u.name, s.student_code, a.status, a.method
    FROM enrollments e
    JOIN users u ON u.id = e.student_user_id
    JOIN students s ON s.user_id = e.student_user_id
    LEFT JOIN attendance a ON a.session_id = ? AND a.student_user_id = e.student_user_id
    WHERE e.batch_id = ? AND e.status = 'active' ORDER BY u.name`).all(session.id, batch.id).map(camel)
  send(res, { session: camel(session), roster })
})

app.post('/api/sessions/:id/mark', auth, allow('owner', 'teacher'), (req, res) => {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ? AND institute_id = ?').get(req.params.id, req.user.institute_id)
  if (!session) return fail(res, 404, 'Session not found')
  if (ownsBatch(req.user, session.batch_id) === false) return fail(res, 403, 'You cannot mark this batch')
  const records = Array.isArray(req.body.records) ? req.body.records : []
  const allowed = new Set(['present', 'absent', 'late'])
  let smsQueued = 0
  db.exec('BEGIN')
  try {
    for (const record of records) {
      if (!allowed.has(record.status)) continue
      const enrolled = db.prepare(`SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ? AND status = 'active'`).get(session.batch_id, record.studentUserId)
      if (!enrolled) continue
      const previous = db.prepare('SELECT * FROM attendance WHERE session_id = ? AND student_user_id = ?').get(session.id, record.studentUserId)
      const method = ['manual', 'qr', 'scan'].includes(record.method) ? record.method : 'manual'
      if (previous) {
        db.prepare('UPDATE attendance SET status = ?, method = ?, marked_by = ? WHERE id = ?').run(record.status, method, req.user.id, previous.id)
      } else {
        db.prepare(`INSERT INTO attendance (id, institute_id, session_id, student_user_id, status, method, marked_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id(), req.user.institute_id, session.id, record.studentUserId, record.status, method, req.user.id, new Date().toISOString())
      }
      if (record.status === 'absent' && previous?.status !== 'absent') {
        const student = presentStudent(record.studentUserId)
        const text = `${student.name} was marked absent on ${session.held_on}.`
        notify({ instituteId: req.user.institute_id, userId: record.studentUserId, title: 'Absent', body: text })
        if (student.parentUserId) {
          notify({ instituteId: req.user.institute_id, userId: student.parentUserId, title: 'Absence notice', body: text })
          notify({
            instituteId: req.user.institute_id, userId: student.parentUserId, title: 'SMS not sent',
            body: 'An SMS gateway is not connected, so no SMS was sent. The absence is saved in the app.',
            channel: 'sms', delivery: 'not_configured',
          })
          smsQueued += 1
        }
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  send(res, { saved: true, sms: smsQueued ? { sent: false, reason: 'SMS gateway is not connected' } : null })
})

app.post('/api/attendance/scan', auth, allow('owner', 'teacher'), (req, res) => {
  const code = String(req.body.code || '').replace('NXATT|', '').trim().toUpperCase()
  const student = db.prepare('SELECT * FROM students WHERE student_code = ? AND institute_id = ?').get(code, req.user.institute_id)
  if (!student) return fail(res, 404, 'No student in your institute has that ID')
  const batch = ownsBatch(req.user, req.body.batchId)
  if (!batch) return fail(res, 403, 'Choose one of your batches')
  const enrolled = db.prepare(`SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ? AND status = 'active'`).get(batch.id, student.user_id)
  if (!enrolled) return fail(res, 409, 'This student is not enrolled in the selected batch')
  const heldOn = colomboDate()
  let session = db.prepare('SELECT * FROM sessions WHERE batch_id = ? AND held_on = ?').get(batch.id, heldOn)
  if (!session) {
    const sessionId = id()
    db.prepare(`INSERT INTO sessions (id, institute_id, batch_id, held_on, topic, created_by) VALUES (?, ?, ?, ?, 'QR attendance', ?)`).run(sessionId, req.user.institute_id, batch.id, heldOn, req.user.id)
    session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId)
  }
  const status = ['present', 'late'].includes(req.body.status) ? req.body.status : 'present'
  const previous = db.prepare('SELECT * FROM attendance WHERE session_id = ? AND student_user_id = ?').get(session.id, student.user_id)
  if (previous) db.prepare(`UPDATE attendance SET status = ?, method = 'qr', marked_by = ? WHERE id = ?`).run(status, req.user.id, previous.id)
  else db.prepare(`INSERT INTO attendance (id, institute_id, session_id, student_user_id, status, method, marked_by, created_at) VALUES (?, ?, ?, ?, ?, 'qr', ?, ?)`).run(id(), req.user.institute_id, session.id, student.user_id, status, req.user.id, new Date().toISOString())
  send(res, { student: presentStudent(student.user_id), status, sessionId: session.id })
})

function examAccess(user, exam) {
  if (!exam || exam.institute_id !== user.institute_id) return false
  if (user.role === 'owner') return true
  if (user.role === 'teacher') return ownsBatch(user, exam.batch_id) !== false
  const ids = studentIds(user) || []
  if (!ids.length) return false
  return Boolean(db.prepare(`SELECT 1 FROM enrollments WHERE batch_id = ? AND status = 'active' AND student_user_id IN (${ids.map(() => '?').join(',')})`).get(exam.batch_id, ...ids))
}

function presentExam(exam) {
  const batch = db.prepare('SELECT b.*, c.name AS class_name, c.level FROM batches b JOIN classes c ON c.id = b.class_id WHERE b.id = ?').get(exam.batch_id)
  const marks = db.prepare(`SELECT m.*, u.name, s.student_code FROM marks m
    JOIN users u ON u.id = m.student_user_id JOIN students s ON s.user_id = m.student_user_id
    WHERE m.exam_id = ? ORDER BY m.marks DESC, u.name`).all(exam.id)
  const highest = marks[0]?.marks ?? null
  const average = marks.length ? Math.round((marks.reduce((sum, row) => sum + row.marks, 0) / marks.length) * 10) / 10 : null
  let lastMarks = null
  let currentRank = 0
  const rankList = marks.map((row, index) => {
    if (row.marks !== lastMarks) currentRank = index + 1
    lastMarks = row.marks
    return { ...camel(row), rank: currentRank }
  })
  return {
    ...camel(exam),
    className: batch?.class_name,
    batchName: batch?.name,
    level: batch?.level,
    highest, average, sat: marks.length,
    rankList,
  }
}

app.get('/api/exams', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM exams WHERE institute_id = ? ORDER BY held_on DESC').all(req.user.institute_id)
  send(res, rows.filter((row) => examAccess(req.user, row)).map(presentExam))
})

app.post('/api/exams', auth, allow('owner', 'teacher'), (req, res) => {
  const batch = ownsBatch(req.user, req.body.batchId)
  if (!batch) return fail(res, 403, 'Choose one of your batches')
  const total = Number(req.body.totalMarks)
  if (!String(req.body.name || '').trim() || !Number.isFinite(total) || total <= 0 || total > 1000) return fail(res, 400, 'Enter an exam name and a total mark')
  const examId = id()
  db.prepare('INSERT INTO exams (id, institute_id, batch_id, name, held_on, total_marks, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    examId, req.user.institute_id, batch.id, String(req.body.name).trim(), req.body.heldOn || colomboDate(), total, req.user.id,
  )
  send(res, presentExam(db.prepare('SELECT * FROM exams WHERE id = ?').get(examId)), 201)
})

app.post('/api/exams/:id/marks', auth, allow('owner', 'teacher'), (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.id)
  if (!examAccess(req.user, exam) || req.user.role === 'student') return fail(res, 403, 'You cannot enter these marks')
  const records = Array.isArray(req.body.marks) ? req.body.marks : []
  db.exec('BEGIN')
  try {
    for (const record of records) {
      const value = Number(record.marks)
      if (!Number.isFinite(value) || value < 0 || value > exam.total_marks) throw Object.assign(new Error('Marks must be between 0 and the exam total'), { status: 400 })
      const enrolled = db.prepare(`SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ?`).get(exam.batch_id, record.studentUserId)
      if (!enrolled) continue
      const existing = db.prepare('SELECT id FROM marks WHERE exam_id = ? AND student_user_id = ?').get(exam.id, record.studentUserId)
      if (existing) db.prepare('UPDATE marks SET marks = ? WHERE id = ?').run(value, existing.id)
      else db.prepare('INSERT INTO marks (id, exam_id, student_user_id, marks) VALUES (?, ?, ?, ?)').run(id(), exam.id, record.studentUserId, value)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    if (error.status) return fail(res, error.status, error.message)
    throw error
  }
  send(res, presentExam(db.prepare('SELECT * FROM exams WHERE id = ?').get(exam.id)))
})

app.get('/api/exams/:id/export.csv', auth, (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(req.params.id)
  if (!examAccess(req.user, exam)) return fail(res, 404, 'Exam not found')
  const view = presentExam(exam)
  const lines = [['Rank', 'Student ID', 'Name', 'Marks', 'Total', 'Class grade']]
  for (const row of view.rankList) {
    const pct = (row.marks / view.totalMarks) * 100
    const grade = pct >= 75 ? 'A' : pct >= 65 ? 'B' : pct >= 55 ? 'C' : pct >= 40 ? 'S' : 'F'
    lines.push([row.rank, row.studentCode, row.name, row.marks, view.totalMarks, grade])
  }
  const csv = `\uFEFF${lines.map((line) => line.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n')}\n`
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="results-${exam.id}.csv"`)
  res.send(csv)
})

function canReadMaterial(user, material) {
  if (!material || material.institute_id !== user.institute_id) return false
  if (user.role === 'owner') return true
  if (user.role === 'teacher') return material.teacher_id === user.id || ownsBatch(user, material.batch_id) !== false
  const ids = studentIds(user) || []
  if (user.role === 'parent') return false
  return ids.some((studentId) => db.prepare(`SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ? AND status = 'active'`).get(material.batch_id, studentId))
}

app.get('/api/materials', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM materials WHERE institute_id = ? ORDER BY created_at DESC').all(req.user.institute_id)
  const visible = rows.filter((row) => canReadMaterial(req.user, row)).map((row) => {
    const batch = db.prepare('SELECT b.name, c.name AS class_name, c.level, y.name AS year_name FROM batches b JOIN classes c ON c.id = b.class_id JOIN academic_years y ON y.id = c.academic_year_id WHERE b.id = ?').get(row.batch_id)
    const teacher = publicUser(db.prepare('SELECT id, name FROM users WHERE id = ?').get(row.teacher_id))
    return { ...camel(row), batchName: batch?.name, className: batch?.class_name, level: batch?.level, yearName: batch?.year_name, teacherName: teacher?.name }
  })
  send(res, visible)
})

app.post('/api/materials', auth, allow('owner', 'teacher'), upload.single('file'), (req, res) => {
  const batch = ownsBatch(req.user, req.body.batchId)
  if (!batch && req.user.role === 'teacher') {
    if (req.file) fs.unlinkSync(req.file.path)
    return fail(res, 403, 'Upload notes only to your batches')
  }
  if (!batch) {
    if (req.file) fs.unlinkSync(req.file.path)
    return fail(res, 404, 'Batch not found')
  }
  if (!req.file) return fail(res, 400, 'Upload a PDF, document, spreadsheet, image, or MP4 up to 25 MB')
  if (!MATERIAL_CATEGORIES.includes(req.body.category)) {
    fs.unlinkSync(req.file.path)
    return fail(res, 400, 'Choose a material category')
  }
  const materialId = id()
  db.prepare(`INSERT INTO materials
    (id, institute_id, batch_id, teacher_id, title, category, description, filename, stored_name, mime, size_bytes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    materialId, req.user.institute_id, batch.id, req.user.id, String(req.body.title || req.file.originalname).trim(),
    req.body.category, String(req.body.description || '').trim(), req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, new Date().toISOString(),
  )
  send(res, camel(db.prepare('SELECT * FROM materials WHERE id = ?').get(materialId)), 201)
})

app.get('/api/materials/:id/file', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id)
  if (!canReadMaterial(req.user, row)) return fail(res, 404, 'You do not have access to this file')
  res.setHeader('Content-Type', row.mime)
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(row.filename)}"`)
  res.sendFile(path.resolve(uploadDir, path.basename(row.stored_name)))
})

app.post('/api/materials/:id/submit', auth, allow('student'), upload.single('file'), (req, res) => {
  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id)
  if (!canReadMaterial(req.user, material) || material.category !== 'Assignments') {
    if (req.file) fs.unlinkSync(req.file.path)
    return fail(res, 403, 'This assignment is not open for you')
  }
  if (!req.file) return fail(res, 400, 'Attach your answer file')
  db.prepare(`INSERT INTO submissions (id, institute_id, material_id, student_user_id, note, filename, stored_name, mime, size_bytes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    id(), req.user.institute_id, material.id, req.user.id, String(req.body.note || '').trim(),
    req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, new Date().toISOString(),
  )
  send(res, { submitted: true }, 201)
})

app.get('/api/materials/:id/submissions', auth, allow('owner', 'teacher'), (req, res) => {
  const material = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id)
  if (!canReadMaterial(req.user, material)) return fail(res, 404, 'Material not found')
  send(res, db.prepare(`SELECT sub.*, u.name FROM submissions sub JOIN users u ON u.id = sub.student_user_id WHERE sub.material_id = ?`).all(material.id).map(camel))
})

app.get('/api/announcements', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM announcements WHERE institute_id = ? ORDER BY created_at DESC LIMIT 100').all(req.user.institute_id)
  const visible = rows.filter((row) => {
    if (req.user.role === 'owner' || req.user.role === 'cashier') return true
    if (row.audience === 'teachers' && req.user.role !== 'teacher') return false
    if (row.audience === 'students' && req.user.role !== 'student' && req.user.role !== 'parent') return false
    if (row.audience === 'parents' && req.user.role !== 'parent') return false
    if (!row.batch_id) return row.audience === 'all' || row.audience === `${req.user.role}s` || (row.audience === 'students' && req.user.role === 'parent')
    if (req.user.role === 'teacher') return ownsBatch(req.user, row.batch_id) !== false
    const ids = studentIds(req.user) || []
    return ids.some((studentId) => db.prepare('SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ? AND status = \'active\'').get(row.batch_id, studentId))
  })
  send(res, visible.map((row) => ({ ...camel(row), author: publicUser(db.prepare('SELECT id, name, role FROM users WHERE id = ?').get(row.created_by))?.name })))
})

app.post('/api/announcements', auth, allow('owner', 'teacher'), (req, res) => {
  const title = String(req.body.title || '').trim()
  const body = String(req.body.body || '').trim()
  if (title.length < 3 || body.length < 3) return fail(res, 400, 'Write a title and a message')
  const audience = ['all', 'students', 'parents', 'teachers', 'batch'].includes(req.body.audience) ? req.body.audience : 'all'
  let batchId = null
  if (audience === 'batch' || req.body.batchId) {
    const batch = ownsBatch(req.user, req.body.batchId)
    if (!batch) return fail(res, 403, 'Choose one of your batches')
    batchId = batch.id
  }
  const announcementId = id()
  db.prepare(`INSERT INTO announcements (id, institute_id, batch_id, audience, title, body, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(announcementId, req.user.institute_id, batchId, batchId ? 'batch' : audience, title, body, req.user.id, new Date().toISOString())
  const users = db.prepare('SELECT * FROM users WHERE institute_id = ? AND status = \'active\'').all(req.user.institute_id)
  for (const user of users) {
    if (user.id === req.user.id) continue
    const fakeReq = { user, role: user.role }
    const match = audience === 'all'
      || (audience === 'students' && (user.role === 'student' || user.role === 'parent'))
      || (audience === 'parents' && user.role === 'parent')
      || (audience === 'teachers' && user.role === 'teacher')
      || (batchId && (user.role === 'student' || user.role === 'parent') && (studentIds(user) || []).some((studentId) => db.prepare('SELECT 1 FROM enrollments WHERE batch_id = ? AND student_user_id = ?').get(batchId, studentId)))
      || (batchId && user.role === 'teacher' && ownsBatch(user, batchId))
    if (!match) continue
    notify({ instituteId: req.user.institute_id, userId: user.id, title, body })
    notify({
      instituteId: req.user.institute_id, userId: user.id, title: 'Email not sent',
      body: 'Email delivery is not configured, so this announcement was saved in the app only.',
      channel: 'email', delivery: 'not_configured',
    })
    void fakeReq
  }
  send(res, camel(db.prepare('SELECT * FROM announcements WHERE id = ?').get(announcementId)), 201)
})

app.get('/api/notifications', auth, (req, res) => {
  send(res, db.prepare('SELECT * FROM notifications WHERE user_id = ? AND institute_id = ? ORDER BY created_at DESC LIMIT 80').all(req.user.id, req.user.institute_id).map(camel))
})

app.post('/api/notifications/read', auth, (req, res) => {
  db.prepare(`UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?`).run(new Date().toISOString(), req.body.id, req.user.id)
  send(res, { read: true })
})

app.post('/api/notifications/read-all', auth, (req, res) => {
  db.prepare(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL AND channel = 'in_app'`).run(new Date().toISOString(), req.user.id)
  send(res, { read: true })
})

app.get('/api/timetable', auth, (req, res) => {
  const requested = req.query.studentId ? String(req.query.studentId) : ''
  const ids = requested ? (canSeeStudent(req.user, requested) ? [requested] : []) : (req.user.role === 'teacher'
    ? null
    : studentIds(req.user))
  if (requested && !ids.length) return fail(res, 404, 'Student not found')
  let rows
  if (req.user.role === 'teacher' && !requested) {
    rows = db.prepare(`SELECT b.*, c.name AS class_name, c.mode, c.medium, c.kind, u.name AS teacher_name
      FROM batches b JOIN classes c ON c.id = b.class_id JOIN users u ON u.id = b.teacher_id
      WHERE b.institute_id = ? AND (b.teacher_id = ? OR c.teacher_id = ?)`).all(req.user.institute_id, req.user.id, req.user.id)
  } else if (req.user.role === 'owner' && !requested) {
    rows = db.prepare(`SELECT b.*, c.name AS class_name, c.mode, c.medium, c.kind, u.name AS teacher_name
      FROM batches b JOIN classes c ON c.id = b.class_id JOIN users u ON u.id = b.teacher_id WHERE b.institute_id = ?`).all(req.user.institute_id)
  } else {
    if (!ids?.length) return send(res, [])
    rows = db.prepare(`SELECT DISTINCT b.*, c.name AS class_name, c.mode, c.medium, c.kind, u.name AS teacher_name, e.student_user_id
      FROM batches b JOIN classes c ON c.id = b.class_id JOIN users u ON u.id = b.teacher_id
      JOIN enrollments e ON e.batch_id = b.id AND e.status = 'active'
      WHERE b.institute_id = ? AND e.student_user_id IN (${ids.map(() => '?').join(',')})`).all(req.user.institute_id, ...ids)
  }
  send(res, rows.map(camel))
})

app.get('/api/dashboard', auth, (req, res) => {
  const user = req.user
  const now = colomboNow()
  const month = now.date.slice(0, 7)
  const base = { role: user.role, now, institute: camel(db.prepare('SELECT * FROM institutes WHERE id = ?').get(user.institute_id)) }
  if (user.role === 'owner' || user.role === 'cashier') {
    const todayPay = collectionRows(user.institute_id, now.date, now.date, null)
    const monthPay = collectionRows(user.institute_id, `${month}-01`, `${month}-31`, null)
    const invoices = db.prepare('SELECT * FROM invoices WHERE institute_id = ?').all(user.institute_id).map(presentInvoice)
    send(res, {
      ...base,
      students: db.prepare('SELECT COUNT(*) AS count FROM students WHERE institute_id = ?').get(user.institute_id).count,
      teachers: db.prepare(`SELECT COUNT(*) AS count FROM users WHERE institute_id = ? AND role = 'teacher' AND status = 'active'`).get(user.institute_id).count,
      classes: db.prepare(`SELECT COUNT(*) AS count FROM classes WHERE institute_id = ? AND status = 'active'`).get(user.institute_id).count,
      pendingStaff: db.prepare(`SELECT COUNT(*) AS count FROM users WHERE institute_id = ? AND status = 'pending'`).get(user.institute_id).count,
      pendingPayments: db.prepare(`SELECT COUNT(*) AS count FROM payments WHERE institute_id = ? AND status = 'pending_verification'`).get(user.institute_id).count,
      todayTotal: todayPay.reduce((sum, row) => sum + row.amountLkr, 0),
      monthTotal: monthPay.reduce((sum, row) => sum + row.amountLkr, 0),
      outstanding: invoices.reduce((sum, row) => sum + row.balance, 0),
      recentPayments: db.prepare('SELECT * FROM payments WHERE institute_id = ? ORDER BY created_at DESC LIMIT 6').all(user.institute_id).map(presentPayment),
    })
    return
  }
  if (user.role === 'teacher') {
    const classes = db.prepare('SELECT * FROM classes WHERE institute_id = ? AND teacher_id = ?').all(user.institute_id, user.id).map(presentClass)
    const earnings = collectionRows(user.institute_id, `${month}-01`, `${month}-31`, user.id)
    send(res, {
      ...base,
      classes,
      todayBatches: db.prepare(`SELECT b.*, c.name AS class_name FROM batches b JOIN classes c ON c.id = b.class_id
        WHERE b.institute_id = ? AND b.day = ? AND (b.teacher_id = ? OR c.teacher_id = ?)`).all(user.institute_id, now.weekday, user.id, user.id).map(camel),
      monthEarnings: earnings.reduce((sum, row) => sum + row.amountLkr, 0),
      studentCount: studentIds(user).length,
    })
    return
  }
  const ids = studentIds(user) || []
  const invoices = ids.length ? visibleInvoices(user) : []
  const attendance = attendanceFor(user.institute_id, ids)
  const present = attendance.filter((row) => row.status === 'present' || row.status === 'late').length
  send(res, {
    ...base,
    children: user.role === 'parent' ? ids.map(presentStudent) : [],
    attendancePct: attendance.length ? Math.round((present / attendance.length) * 100) : null,
    balance: invoices.reduce((sum, row) => sum + row.balance, 0),
    pending: invoices.reduce((sum, row) => sum + row.pending, 0),
    invoices: invoices.slice(0, 6),
    results: resultsFor(user.institute_id, ids).slice(0, 5),
    classes: ids.length ? db.prepare(`SELECT DISTINCT c.name, b.day, b.start_time, b.end_time, b.hall, c.mode
      FROM enrollments e JOIN batches b ON b.id = e.batch_id JOIN classes c ON c.id = b.class_id
      WHERE e.student_user_id IN (${ids.map(() => '?').join(',')}) AND e.status = 'active'`).all(...ids).map(camel) : [],
  })
})

app.use((error, _req, res, _next) => {
  if (error?.code === 'LIMIT_FILE_SIZE') return fail(res, 400, 'That file is too large')
  console.error(error)
  fail(res, 500, 'Something went wrong while saving that')
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`NexusClass API listening on http://127.0.0.1:${PORT}`)
})
