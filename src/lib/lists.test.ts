import { describe, expect, it } from 'vitest'
import { MAX_LIST_NAME_LENGTH, validateListName } from './lists'

describe('validateListName', () => {
  it('rejects blank names and names longer than the limit', () => {
    expect(validateListName('   ')).toBe('Please enter a list name.')
    expect(validateListName('x'.repeat(MAX_LIST_NAME_LENGTH + 1))).toBe(
      `List name must be ${MAX_LIST_NAME_LENGTH} characters or fewer.`,
    )
  })

  it('accepts names at the limit after trimming', () => {
    expect(validateListName(` ${'x'.repeat(MAX_LIST_NAME_LENGTH)} `)).toBeNull()
  })
})
