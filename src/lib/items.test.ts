import { describe, expect, it } from 'vitest'
import { MAX_ITEM_TEXT_LENGTH, validateItemText } from './items'

describe('validateItemText', () => {
  it('rejects blank item text and text over the limit', () => {
    expect(validateItemText(' \n ')).toBe('Please enter an item.')
    expect(validateItemText('x'.repeat(MAX_ITEM_TEXT_LENGTH + 1))).toBe(
      `Item text must be ${MAX_ITEM_TEXT_LENGTH} characters or fewer.`,
    )
  })

  it('accepts trimmed text at the limit', () => {
    expect(validateItemText(` ${'x'.repeat(MAX_ITEM_TEXT_LENGTH)} `)).toBeNull()
  })
})
