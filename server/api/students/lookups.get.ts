import { prisma } from '~~/server/utils/prisma'
import { requireUser } from '~~/server/utils/auth'

export default defineEventHandler(async (event) => {
  await requireUser(event)
  const [sessions, dietaryTags] = await Promise.all([
    prisma.session.findMany({
      include: { school: true },
      orderBy: [{ school: { name: 'asc' } }, { dayOfWeek: 'asc' }],
    }),
    prisma.dietaryTag.findMany({ orderBy: { label: 'asc' } }),
  ])
  return {
    sessions: sessions.map((s) => ({
      id: s.id,
      label: `${s.school.name} — ${s.dayOfWeek.charAt(0) + s.dayOfWeek.slice(1).toLowerCase()}`,
    })),
    dietaryTags: dietaryTags
      .filter((t) => t.code !== 'OPT_OUT')
      .map((t) => ({ id: t.id, code: t.code, label: t.label })),
  }
})
