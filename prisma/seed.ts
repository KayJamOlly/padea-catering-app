import 'dotenv/config'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as XLSX from 'xlsx'
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../server/generated/prisma/client'
import {
  CATERERS,
  SCHOOL_CODES,
  EXCLUSIONS,
  ABSENCES,
  DIETARY_TAGS,
  normaliseDietaryToken,
} from './seed-data'

const __dirname = dirname(fileURLToPath(import.meta.url))
const RES = resolve(__dirname, '../data/Resources')

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const DAY_MAP: Record<string, any> = {
  monday: 'MONDAY', tuesday: 'TUESDAY', wednesday: 'WEDNESDAY', thursday: 'THURSDAY',
  friday: 'FRIDAY', saturday: 'SATURDAY', sunday: 'SUNDAY',
}

function toIsoDate(d: Date | string): string {
  if (typeof d === 'string') return d.slice(0, 10)
  // Use UTC parts to avoid TZ shifting a date-only value.
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10)
}

function sheetRows(ws: XLSX.WorkSheet): any[][] {
  return XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, blankrows: false, defval: null })
}

async function wipe() {
  // Children first, then parents.
  await prisma.mealFeedback.deleteMany()
  await prisma.orderLine.deleteMany()
  await prisma.order.deleteMany()
  await prisma.absence.deleteMany()
  await prisma.studentDietaryTag.deleteMany()
  await prisma.exclusion.deleteMany()
  await prisma.student.deleteMany()
  await prisma.session.deleteMany()
  await prisma.menuItem.deleteMany()
  await prisma.catererContact.deleteMany()
  await prisma.catererMoq.deleteMany()
  await prisma.catererSchool.deleteMany()
  await prisma.manager.deleteMany()
  await prisma.caterer.deleteMany()
  await prisma.dietaryTag.deleteMany()
  await prisma.rolePermission.deleteMany()
  await prisma.user.deleteMany()
  await prisma.role.deleteMany()
  await prisma.permission.deleteMany()
  await prisma.school.deleteMany()
}

async function main() {
  console.log('Seeding Padea Operations database...')
  await wipe()

  // --- Dietary tags ------------------------------------------------------
  const tagByCode = new Map<string, number>()
  for (const t of DIETARY_TAGS) {
    const row = await prisma.dietaryTag.create({ data: t })
    tagByCode.set(t.code, row.id)
  }

  // --- Parse sessions.xlsx ----------------------------------------------
  const sessionsWb = XLSX.read(readFileSync(resolve(RES, 'sessions.xlsx')), { type: 'buffer', cellDates: true })
  const sRows = sheetRows(sessionsWb.Sheets[sessionsWb.SheetNames[0]])
  const sHeader = sRows[0].map((h: any) => String(h).trim())
  const col = (name: string) => sHeader.indexOf(name)
  const sessionRecords = sRows.slice(1)
    .filter((r) => r[col('school')])
    .map((r) => ({
      school: String(r[col('school')]).trim(),
      region: String(r[col('region')]).trim(),
      caterer: String(r[col('caterer')]).trim(),
      date: r[col('date')] as Date,
      day: String(r[col('day')]).trim(),
      manager: r[col('manager')] ? String(r[col('manager')]).trim() : null,
      mobile: r[col('manager-mobile')] ? String(r[col('manager-mobile')]).trim() : null,
      start: String(r[col('start-time')]).trim(),
      end: String(r[col('end-time')]).trim(),
      dinner: String(r[col('dinner-time')]).trim(),
      yearLevels: String(r[col('year-levels')]).trim(),
      building: r[col('Building')] ? String(r[col('Building')]).trim() : null,
    }))

  // --- Schools (region/building from sessions) ---------------------------
  const schoolByName = new Map<string, number>()
  const schoolNames = [...new Set(sessionRecords.map((s) => s.school))]
  for (const name of schoolNames) {
    const rec = sessionRecords.find((s) => s.school === name)!
    const school = await prisma.school.create({
      data: {
        name,
        shortCode: SCHOOL_CODES[name] ?? name.split(' ').map((w) => w[0]).join('').toUpperCase(),
        region: rec.region,
        building: rec.building,
        room: null, // data gap: brief wants building AND room
      },
    })
    schoolByName.set(name, school.id)
  }

  // --- Caterers, MOQ, contacts, menus, capability ------------------------
  const catererByName = new Map<string, number>()
  for (const c of CATERERS) {
    const caterer = await prisma.caterer.create({
      data: {
        name: c.name,
        region: c.region,
        pricePerMeal: c.pricePerMeal,
        gstInclusive: c.gstInclusive,
        deliveryModel: c.deliveryModel as any,
        deliveryFee: c.deliveryFee,
        moqs: { create: c.moqs },
        contacts: {
          create: c.contacts.map((ct) => ({
            name: ct.name,
            email: ct.email,
            role: ct.role as any,
            isPrimary: ct.isPrimary ?? false,
            wantsCc: ct.wantsCc ?? false,
          })),
        },
        menuItems: {
          create: c.menu.map((m) => ({
            name: m.name,
            glutenFree: !!m.glutenFree,
            dairyFree: !!m.dairyFree,
            nutFree: !!m.nutFree,
            vegetarianOpt: !!m.vegetarianOpt,
            isVegetarian: !!m.isVegetarian,
            containsPork: !!m.containsPork,
            containsBeef: !!m.containsBeef,
            containsLamb: !!m.containsLamb,
            containsFish: !!m.containsFish,
            containsShellfish: !!m.containsShellfish,
          })),
        },
      },
    })
    catererByName.set(c.name, caterer.id)

    // Capability map: union of serves + ableToServe; isCurrent on serves.
    const all = new Set([...c.serves, ...c.ableToServe])
    for (const schoolName of all) {
      const schoolId = schoolByName.get(schoolName)
      if (!schoolId) {
        console.warn(`  ! capability references unknown school: ${schoolName}`)
        continue
      }
      await prisma.catererSchool.create({
        data: { catererId: caterer.id, schoolId, isCurrent: c.serves.includes(schoolName) },
      })
    }
  }

  // --- Managers + Sessions ----------------------------------------------
  const managerByKey = new Map<string, number>()
  async function getManager(name: string | null, mobile: string | null): Promise<number | null> {
    if (!name) return null
    const key = `${name}|${mobile ?? ''}`
    if (managerByKey.has(key)) return managerByKey.get(key)!
    const m = await prisma.manager.create({ data: { name, mobile: mobile ?? '' } })
    managerByKey.set(key, m.id)
    return m.id
  }

  // session lookup maps
  const sessionBySchoolDay = new Map<string, number>()
  const sessionBySchoolDate = new Map<string, number>()
  for (const s of sessionRecords) {
    const schoolId = schoolByName.get(s.school)!
    const catererId = catererByName.get(s.caterer)
    if (!catererId) console.warn(`  ! session references unknown caterer: ${s.caterer}`)
    const managerId = await getManager(s.manager, s.mobile)
    const dayEnum = DAY_MAP[s.day.toLowerCase()]
    const realWeekday = s.date instanceof Date
      ? s.date.toLocaleDateString('en-US', { weekday: 'long' })
      : '?'
    if (dayEnum && realWeekday !== '?' && realWeekday.toLowerCase() !== s.day.toLowerCase()) {
      console.log(`  ~ ${s.school}: label=${s.day} but ${toIsoDate(s.date)} is ${realWeekday} (using day label as schedule key)`)
    }
    const session = await prisma.session.create({
      data: {
        schoolId,
        dayOfWeek: dayEnum,
        exampleDate: s.date ? new Date(toIsoDate(s.date)) : null,
        catererId: catererId!,
        startTime: s.start,
        endTime: s.end,
        dinnerTime: s.dinner,
        yearLevels: s.yearLevels,
        building: s.building,
        room: null,
        defaultManagerId: managerId,
      },
    })
    sessionBySchoolDay.set(`${s.school}|${dayEnum}`, session.id)
    if (s.date) sessionBySchoolDate.set(`${s.school}|${toIsoDate(s.date)}`, session.id)
  }

  // --- Students from students.xlsx --------------------------------------
  const studentsWb = XLSX.read(readFileSync(resolve(RES, 'students.xlsx')), { type: 'buffer' })
  let studentCount = 0
  let optOutCount = 0
  const unknownTokens = new Set<string>()
  // roster index for absence matching: sessionId -> Map(lowerName -> studentId)
  const rosterIndex = new Map<number, Map<string, number>>()

  for (const sheetName of studentsWb.SheetNames) {
    const rows = sheetRows(studentsWb.Sheets[sheetName])
    if (!rows.length) continue
    const title = String(rows[0][0] ?? '').trim() // e.g. "Loreto College - Monday"
    const dashIdx = title.lastIndexOf(' - ')
    if (dashIdx === -1) { console.warn(`  ! cannot parse roster title: ${title}`); continue }
    const schoolName = title.slice(0, dashIdx).trim()
    const dayLabel = title.slice(dashIdx + 3).trim()
    const dayEnum = DAY_MAP[dayLabel.toLowerCase()]
    const sessionId = sessionBySchoolDay.get(`${schoolName}|${dayEnum}`)
    if (!sessionId) { console.warn(`  ! no session for roster ${title}`); continue }

    // find header row
    const hIdx = rows.findIndex((r) => String(r[0]).trim() === 'Student')
    if (hIdx === -1) { console.warn(`  ! no header in roster ${title}`); continue }
    const nameToId = new Map<string, number>()

    for (const r of rows.slice(hIdx + 1)) {
      const name = r[0] ? String(r[0]).trim() : ''
      if (!name) continue
      const yearLevel = Number(r[1]) || 0
      const subjects = r[2] ? String(r[2]).trim() : null
      const rawDietary = r[3] ? String(r[3]).trim() : null
      const studentEmail = r[4] ? String(r[4]).trim() : null
      const parentName = r[5] ? String(r[5]).trim() : null
      const parentEmail = r[6] ? String(r[6]).trim() : null
      const parentMobile = r[7] ? String(r[7]).trim() : null

      // normalise dietary -> tag codes
      const codes = new Set<string>()
      if (rawDietary) {
        for (const tok of rawDietary.split(',')) {
          const code = normaliseDietaryToken(tok)
          if (code) codes.add(code)
          else if (tok.trim()) unknownTokens.add(tok.trim())
        }
      }
      const optedOut = codes.has('OPT_OUT')
      if (optedOut) optOutCount++

      const student = await prisma.student.create({
        data: {
          name, yearLevel, subjects, studentEmail, parentName, parentEmail, parentMobile,
          rawDietary, optedOut, sessionId,
          dietaryTags: {
            create: [...codes].map((code) => ({ tagId: tagByCode.get(code)! })),
          },
        },
      })
      nameToId.set(name.toLowerCase(), student.id)
      studentCount++
    }
    rosterIndex.set(sessionId, nameToId)
  }

  // --- Exclusions --------------------------------------------------------
  for (const ex of EXCLUSIONS) {
    const sessionId = sessionBySchoolDate.get(`${ex.school}|${ex.date}`)
    if (!sessionId) { console.warn(`  ! exclusion: no session for ${ex.school} ${ex.date}`); continue }
    await prisma.exclusion.create({
      data: {
        sessionId,
        date: new Date(ex.date),
        allYearLevels: ex.allYearLevels,
        yearLevels: ex.yearLevels,
        reason: ex.reason,
      },
    })
  }

  // --- Absences (link to roster by name; null if unmatched) --------------
  let absenceMatched = 0
  let absenceUnmatched = 0
  for (const ab of ABSENCES) {
    const sessionId = sessionBySchoolDate.get(`${ab.school}|${ab.date}`)
    if (!sessionId) { console.warn(`  ! absence: no session for ${ab.school} ${ab.date}`); continue }
    const roster = rosterIndex.get(sessionId)
    for (const rawName of ab.names) {
      const studentId = roster?.get(rawName.toLowerCase()) ?? null
      if (studentId) absenceMatched++; else absenceUnmatched++
      await prisma.absence.create({
        data: { sessionId, date: new Date(ab.date), rawName, studentId },
      })
    }
  }

  // --- Users / roles / permissions --------------------------------------
  const PAGES = ['dashboard', 'sessions', 'schools', 'students', 'caterers', 'menus', 'orders', 'feedback', 'users', 'roles']
  const APIS = ['orders:write', 'caterers:write', 'menus:write', 'sessions:write', 'schools:write', 'students:write', 'feedback:write', 'users:write', 'roles:write']
  const permByKey = new Map<string, number>()
  for (const p of PAGES) {
    const row = await prisma.permission.create({ data: { key: `page:${p}`, label: `View ${p}`, type: 'PAGE' } })
    permByKey.set(row.key, row.id)
  }
  for (const a of APIS) {
    const row = await prisma.permission.create({ data: { key: `api:${a}`, label: `API ${a}`, type: 'API' } })
    permByKey.set(row.key, row.id)
  }

  const allPermIds = [...permByKey.values()]
  const admin = await prisma.role.create({
    data: {
      name: 'Administrator',
      description: 'Full access to all pages and API actions.',
      permissions: { create: allPermIds.map((id) => ({ permissionId: id })) },
    },
  })
  // Coordinator: all pages except users/roles; operational API writes.
  const coordKeys = [
    ...PAGES.filter((p) => !['users', 'roles'].includes(p)).map((p) => `page:${p}`),
    'api:orders:write', 'api:caterers:write', 'api:menus:write', 'api:sessions:write', 'api:schools:write', 'api:students:write', 'api:feedback:write',
  ]
  const coordinator = await prisma.role.create({
    data: {
      name: 'Coordinator',
      description: 'Runs the catering process; no user/role administration.',
      permissions: { create: coordKeys.map((k) => ({ permissionId: permByKey.get(k)! })) },
    },
  })
  // Viewer: read-only pages.
  const viewerKeys = PAGES.filter((p) => !['users', 'roles'].includes(p)).map((p) => `page:${p}`)
  const viewer = await prisma.role.create({
    data: {
      name: 'Viewer',
      description: 'Read-only access to operational pages.',
      permissions: { create: viewerKeys.map((k) => ({ permissionId: permByKey.get(k)! })) },
    },
  })

  const hash = await bcrypt.hash('padea1234', 10)
  await prisma.user.create({ data: { email: 'admin@padea.com.au', name: 'Admin', passwordHash: hash, roleId: admin.id } })
  await prisma.user.create({ data: { email: 'coordinator@padea.com.au', name: 'Program Coordinator', passwordHash: hash, roleId: coordinator.id } })
  await prisma.user.create({ data: { email: 'viewer@padea.com.au', name: 'Viewer', passwordHash: hash, roleId: viewer.id } })

  // --- Summary -----------------------------------------------------------
  console.log('\nSeed complete:')
  console.log(`  schools:   ${schoolByName.size}`)
  console.log(`  caterers:  ${catererByName.size}`)
  console.log(`  sessions:  ${sessionBySchoolDay.size}`)
  console.log(`  students:  ${studentCount} (opt-outs: ${optOutCount})`)
  console.log(`  exclusions:${EXCLUSIONS.length}  absences: matched ${absenceMatched}, unmatched ${absenceUnmatched}`)
  console.log(`  roles: 3, users: 3 (admin/coordinator/viewer @padea.com.au, password "padea1234")`)
  if (unknownTokens.size) console.log(`  ! unknown dietary tokens: ${[...unknownTokens].join(', ')}`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await prisma.$disconnect() })
