import { describe, expect, it } from 'vitest'

import { formatPhoneNumber } from './format'

describe('formatPhoneNumber', () => {
  it('groups a Brazilian mobile number', () => {
    expect(formatPhoneNumber('5511900000001')).toBe('+55 11 90000-0001')
  })

  it('groups a Brazilian number with eight digits', () => {
    expect(formatPhoneNumber('551130000001')).toBe('+55 11 3000-0001')
  })

  it('only adds the plus sign to other numbers', () => {
    expect(formatPhoneNumber('15550100')).toBe('+15550100')
  })
})
