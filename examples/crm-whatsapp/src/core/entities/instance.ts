/** A WhatsApp number connected to the Zapster account, as the setup screen needs it. */
export interface Instance {
  id: string
  name: string
  /** `connected`, `disconnected` or `offline`. */
  status: string
}

export interface InstancePage {
  instances: Instance[]
  page: number
  /** Total number of instances in the account. */
  total: number
}

export function isConnected(instance: Pick<Instance, 'status'>): boolean {
  return instance.status === 'connected'
}
