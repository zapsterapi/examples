const dateTime = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  hour: '2-digit',
  hour12: false,
  minute: '2-digit',
  month: 'short',
})

const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hour12: false, minute: '2-digit' })

export function formatDateTime(date: Date): string {
  return dateTime.format(date)
}

export function formatTime(date: Date): string {
  return time.format(date)
}

/** `5511900000001` becomes `+55 11 90000-0001`. Other shapes get only the plus sign. */
export function formatPhoneNumber(phoneNumber: string): string {
  const brazilian = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(phoneNumber)
  if (brazilian) return `+55 ${brazilian[1]} ${brazilian[2]}-${brazilian[3]}`

  return `+${phoneNumber}`
}
