/** Liveness probe. It does not touch the database or the Zapster API. */
export function GET() {
  return Response.json({ status: 'ok' })
}
