// Composes the order email to a caterer. Routing rules from caterer-contacts:
//  - TO: the primary order contact(s).
//  - CC: chef contacts, but ONLY where wantsCc is true (one chef opted out).
// The body carries everything the caterer + driver need on delivery day:
// quantities, the arrival window (5–10 min before dinner), the session location
// (building/room) and the on-site manager's mobile.

type Contact = { name: string; email: string; role: string; isPrimary: boolean; wantsCc: boolean }

export type EmailDraft = {
  to: string[]
  cc: string[]
  subject: string
  body: string
}

export function composeOrderEmail(input: {
  catererName: string
  contacts: Contact[]
  schoolName: string
  dayOfWeek: string
  weekOf: string
  building?: string | null
  room?: string | null
  dinnerTime: string
  managerName?: string | null
  managerMobile?: string | null
  lines: { name: string; quantity: number }[]
  totalMeals: number
  unmatched?: { name: string }[]
}): EmailDraft {
  const to = input.contacts
    .filter((c) => c.isPrimary || c.role === 'ORDER_CONTACT')
    .map((c) => c.email)
  const cc = input.contacts.filter((c) => c.role === 'CHEF' && c.wantsCc).map((c) => c.email)

  const subject = `Padea meal order — ${input.schoolName} (${input.dayOfWeek}) — week of ${input.weekOf}`

  const location = [input.building, input.room].filter(Boolean).join(', ') || 'TBC (room not on file)'
  const itemLines = input.lines.map((l) => `  • ${l.quantity} × ${l.name}`).join('\n')
  const unmatchedNote = input.unmatched && input.unmatched.length
    ? `\nSpecial dietary (please advise a suitable option):\n${input.unmatched.map((u) => `  • ${u.name}`).join('\n')}\n`
    : ''

  const body = `Hi ${input.catererName} team,

Please prepare the following individually boxed meals for next week's Padea tutoring session:

${itemLines}

Total meals: ${input.totalMeals}
${unmatchedNote}
Delivery details:
  • School: ${input.schoolName}
  • Day: ${input.dayOfWeek}, week of ${input.weekOf}
  • Location: ${location}
  • Please arrive 5–10 minutes before the dinner break at ${input.dinnerTime} so the on-site manager can set up with the driver's help.
  • On-site manager: ${input.managerName ?? 'TBC'}${input.managerMobile ? ` — ${input.managerMobile}` : ''}

Please reply to confirm. Thank you!

Padea Operations`

  return { to, cc, subject, body }
}
