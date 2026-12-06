import { describe, expect, it } from 'vitest'

import { getInitials } from './avatar'

describe('getInitials', () => {
  it('uses the first and last words', () => {
    expect(getInitials('Marina de Souza Prado')).toBe('MP')
  })

  it('uses one initial for a single word', () => {
    expect(getInitials('otto')).toBe('O')
  })

  it('falls back to a placeholder for names without letters', () => {
    expect(getInitials('+55 11 90000-0001')).toBe('#')
    expect(getInitials('~')).toBe('#')
  })
})
