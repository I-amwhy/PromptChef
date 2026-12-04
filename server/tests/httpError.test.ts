import { describe, expect, it } from 'vitest'
import { HttpError } from '../httpError.ts'

describe('HttpError', () => {
  it('is an Error that carries a status code', () => {
    const error = new HttpError(404, 'Missing')
    expect(error).toBeInstanceOf(Error)
    expect(error.status).toBe(404)
    expect(error.message).toBe('Missing')
  })
})
