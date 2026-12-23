/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'
import { APP_I18N, makeT } from './i18n'

function leaves(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]]
  return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) =>
    leaves(v, path ? `${path}.${k}` : k),
  )
}

const VIETNAMESE = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i

describe('dictionaries (US-129)', () => {
  const en = leaves(APP_I18N.en)
  const vi = leaves(APP_I18N.vi)

  it('have the same keys', () => {
    // `*One` is the English singular; Vietnamese has none and falls back to the plain key.
    const keys = (rows: [string, string][]) =>
      rows
        .map(([k]) => k)
        .filter((k) => !/\.bodyOne$/.test(k))
        .sort()
    expect(keys(en)).toEqual(keys(vi))
  })

  it('have no Vietnamese text in English', () => {
    // `café` is an English word.
    expect(en.filter(([, v]) => VIETNAMESE.test(v.replace('café', '')))).toEqual([])
  })

  it('resolve every literal t() key used in the source', () => {
    const t = makeT('en')
    const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.*'], {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    const missing = Object.entries(sources).flatMap(([file, text]) =>
      [...text.matchAll(/(?<![\w.])t\(\s*'([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)'/g)]
        .filter(([, key]) => t(key) === key)
        .map(([, key]) => `${file}: ${key}`),
    )
    expect(Object.keys(sources).length).toBeGreaterThan(50)
    expect(missing).toEqual([])
  })
})
