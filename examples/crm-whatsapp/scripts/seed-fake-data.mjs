/**
 * Fills a local self-hosted app with fictional contacts, so you can look at
 * the board without connecting a real number. It posts fake webhook events to
 * the running app, the same way the Zapster API would.
 *
 * Usage (with the app running in self-hosted mode):
 *   npm run seed
 *
 * Every name is invented and every phone number is in the fake range
 * +55 11 90000-00XX. Nothing is sent to WhatsApp or to the Zapster API.
 */

const baseUrl = process.env.SEED_URL ?? 'http://localhost:3000'
const webhookKey = process.env.WEBHOOK_KEY

if (!webhookKey) {
  console.error('WEBHOOK_KEY is not set. The seed only works in self-hosted mode (see .env.example).')
  process.exit(1)
}

const MINUTE = 60 * 1000

/** `in` = the contact wrote, `out` = a reply typed on the phone. */
const CONTACTS = [
  {
    messages: [
      ['in', 'Hi! I saw your catalog. Do you still have the oak desk in stock?', 190],
      ['out', 'Hello Marina! Yes, we have three units of the oak desk.', 184],
      ['in', 'Great. What is the delivery time to Campinas?', 12],
    ],
    name: 'Marina Albuquerque',
    suffix: '01',
  },
  {
    messages: [['in', 'Good morning, can I get a quote for 20 office chairs?', 47]],
    name: 'Otávio Brandão',
    suffix: '02',
  },
  {
    messages: [
      ['in', 'Hello, I would like to schedule a visit to the showroom.', 320],
      ['out', 'Of course, Helena. We are open Monday to Saturday, 9:00 to 18:00.', 300],
      ['in', 'Saturday at 10:00 works for me.', 95],
    ],
    name: 'Helena Sarmento',
    suffix: '03',
  },
  {
    messages: [
      ['in', 'Is the 10% discount valid for payment by bank transfer?', 1500],
      ['out', 'Yes, it is. I can send you the order summary today.', 1490],
      ['in', 'Perfect, please send it.', 1480],
      ['out', 'Sent to your email. Let me know if anything is missing.', 1440],
      ['in', 'Thank you, I will review it tonight and get back to you.', 260],
    ],
    name: 'Caio Figueiredo',
    suffix: '04',
  },
  {
    messages: [
      ['in', 'The shelves arrived today. Everything is in perfect condition!', 2900],
      ['out', 'Glad to hear that, Lívia. Thank you for buying with us.', 2890],
    ],
    name: 'Lívia Montenegro',
    suffix: '05',
  },
  {
    messages: [['in', 'Do you deliver on weekends?', 4]],
    name: 'Renato Quintela',
    suffix: '06',
  },
  {
    messages: [
      ['in', 'Order confirmed. Thanks for the quick support.', 4300],
      ['out', 'You are welcome, Bianca. Your invoice is on its way.', 4290],
    ],
    name: 'Bianca Travassos',
    suffix: '07',
  },
]

function buildEvents() {
  const now = Date.now()
  const events = []

  for (const contact of CONTACTS) {
    const phoneNumber = `55119000000${contact.suffix}`

    contact.messages.forEach(([direction, text, minutesAgo], index) => {
      const sentAt = new Date(now - minutesAgo * MINUTE).toISOString()

      events.push({
        created_at: sentAt,
        data: {
          content: { text },
          id: `SEED${contact.suffix}${String(index).padStart(4, '0')}`,
          ...(direction === 'out' ? { origin: 'whatsapp' } : {}),
          recipient: { id: phoneNumber, name: contact.name, phone_number: phoneNumber, type: 'chat' },
          sent_at: sentAt,
          type: 'text',
        },
        id: `seed-${contact.suffix}-${index}`,
        type: direction === 'in' ? 'message.received' : 'message.sent',
      })
    })
  }

  return events
}

let processed = 0

for (const event of buildEvents()) {
  const response = await fetch(`${baseUrl}/api/webhooks/zapster/${webhookKey}`, {
    body: JSON.stringify(event),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  })

  if (!response.ok) {
    console.error(`The app answered ${response.status}. Is it running in self-hosted mode at ${baseUrl}?`)
    process.exit(1)
  }

  const result = await response.json()
  if (result.status === 'processed') processed += 1
}

console.log(`Done. ${processed} new fake messages from ${CONTACTS.length} fictional contacts.`)
