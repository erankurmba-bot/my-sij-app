import express from 'express'
import Database from 'better-sqlite3'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'

const app = express()
app.set('trust proxy', true)
const port = Number(process.env.PORT || 3001)
const root = path.dirname(fileURLToPath(import.meta.url))
fs.mkdirSync(path.join(root, 'data'), { recursive: true })
const database = new Database(path.join(root, 'data', 'sij-contact.sqlite'))

database.exec(`
  CREATE TABLE IF NOT EXISTS contact_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT,
    service TEXT NOT NULL,
    budget TEXT,
    timeline TEXT,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS website_visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT,
    country TEXT,
    region TEXT,
    city TEXT,
    latitude REAL,
    longitude REAL,
    user_agent TEXT,
    page TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS ai_chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT NOT NULL,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'bot')),
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS ai_project_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT NOT NULL,
    requirement TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    name TEXT,
    technology TEXT,
    budget TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`)

const aiRequestColumns = database.prepare('PRAGMA table_info(ai_project_requests)').all()
if (!aiRequestColumns.some((column) => column.name === 'email')) {
  database.exec('ALTER TABLE ai_project_requests ADD COLUMN email TEXT')
}
if (!aiRequestColumns.some((column) => column.name === 'phone')) {
  database.exec('ALTER TABLE ai_project_requests ADD COLUMN phone TEXT')
}
if (!aiRequestColumns.some((column) => column.name === 'name')) {
  database.exec('ALTER TABLE ai_project_requests ADD COLUMN name TEXT')
}
if (!aiRequestColumns.some((column) => column.name === 'technology')) {
  database.exec('ALTER TABLE ai_project_requests ADD COLUMN technology TEXT')
}
if (!aiRequestColumns.some((column) => column.name === 'budget')) {
  database.exec('ALTER TABLE ai_project_requests ADD COLUMN budget TEXT')
}

app.use(express.json({ limit: '64kb' }))

const firstHeaderValue = (value) => {
  if (Array.isArray(value)) return value[0]
  return typeof value === 'string' ? value.split(',')[0].trim() : ''
}

const getVisitorIp = (request) => {
  return firstHeaderValue(request.headers['cf-connecting-ip'])
    || firstHeaderValue(request.headers['x-real-ip'])
    || firstHeaderValue(request.headers['x-forwarded-for'])
    || request.ip
    || ''
}

const saveWebsiteVisit = ({ ipAddress, country, region, city, latitude, longitude, userAgent, page }) => {
  return database.prepare(`
    INSERT INTO website_visits (
      ip_address, country, region, city, latitude, longitude, user_agent, page
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ipAddress,
    country,
    region,
    city,
    latitude,
    longitude,
    userAgent,
    page
  )
}

app.post('/api/visit', (request, response) => {
  const headers = request.headers
  const latitude = Number(request.body?.latitude)
  const longitude = Number(request.body?.longitude)
  const coordinatesValid = Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180

  try {
    const result = saveWebsiteVisit({
      ipAddress: getVisitorIp(request),
      country: request.body?.country || headers['cf-ipcountry'] || '',
      region: request.body?.region || headers['cf-region'] || headers['cf-region-code'] || '',
      city: request.body?.city || headers['cf-ipcity'] || '',
      latitude: coordinatesValid ? latitude : null,
      longitude: coordinatesValid ? longitude : null,
      userAgent: String(headers['user-agent'] || '').slice(0, 500),
      page: typeof request.body?.page === 'string' ? request.body.page.slice(0, 500) : '/'
    })
    return response.status(201).json({ success: true, id: result.lastInsertRowid })
  } catch (error) {
    console.error(error)
    return response.status(500).json({ error: 'Unable to save visit details.' })
  }
})

app.get('/api/chat/history', (request, response) => {
  try {
    const messages = database.prepare(`
      SELECT sender, message, created_at
      FROM ai_chat_messages
      WHERE ip_address = ?
      ORDER BY id ASC
      LIMIT 200
    `).all(getVisitorIp(request))
    return response.json({ messages })
  } catch (error) {
    console.error(error)
    return response.status(500).json({ error: 'Unable to load chat history.' })
  }
})

app.post('/api/chat/message', (request, response) => {
  const sender = request.body?.sender
  const message = typeof request.body?.message === 'string' ? request.body.message.trim() : ''
  if ((sender !== 'user' && sender !== 'bot') || !message) {
    return response.status(400).json({ error: 'Sender and message are required.' })
  }

  try {
    const result = database.prepare(`
      INSERT INTO ai_chat_messages (ip_address, sender, message)
      VALUES (?, ?, ?)
    `).run(getVisitorIp(request), sender, message.slice(0, 4000))
    return response.status(201).json({ success: true, id: result.lastInsertRowid })
  } catch (error) {
    console.error(error)
    return response.status(500).json({ error: 'Unable to save chat message.' })
  }
})

app.post('/api/chat/request', (request, response) => {
  const requirement = typeof request.body?.requirement === 'string' ? request.body.requirement.trim() : ''
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const phone = typeof request.body?.phone === 'string' ? request.body.phone.trim() : ''
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
  const technology = typeof request.body?.technology === 'string' ? request.body.technology.trim() : ''
  const budget = typeof request.body?.budget === 'string' ? request.body.budget.trim() : ''
  if (!requirement) {
    return response.status(400).json({ error: 'Please provide your project requirement.' })
  }

  try {
    const result = database.prepare(`
      INSERT INTO ai_project_requests (ip_address, requirement, email, phone, name, technology, budget)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(getVisitorIp(request), requirement.slice(0, 4000), email, phone.slice(0, 100), name.slice(0, 200), technology.slice(0, 500), budget.slice(0, 500))
    return response.status(201).json({ success: true, id: result.lastInsertRowid })
  } catch (error) {
    console.error(error)
    return response.status(500).json({ error: 'Unable to create project request.' })
  }
})

app.post('/api/contact', (request, response) => {
  const { name, email, phone, company, service, budget, timeline, message } = request.body || {}
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof service !== 'string' || !service.trim() || typeof message !== 'string' || !message.trim()) {
    return response.status(400).json({ error: 'Please provide your name, valid email, service, and message.' })
  }

  try {
    const result = database.prepare(`
      INSERT INTO contact_requests (name, email, phone, company, service, budget, timeline, message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name.trim(), email.trim().toLowerCase(), phone?.trim() || '', company?.trim() || '', service.trim(), budget?.trim() || '', timeline?.trim() || '', message.trim())
    return response.status(201).json({ success: true, id: result.lastInsertRowid })
  } catch (error) {
    console.error(error)
    return response.status(500).json({ error: 'Unable to save your request. Please try again.' })
  }
})

app.listen(port, () => console.log(`SIJ API running at http://localhost:${port}`))
