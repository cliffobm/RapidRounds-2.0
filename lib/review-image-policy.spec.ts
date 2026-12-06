import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasLocalMatch } from 'next/dist/shared/lib/match-local-pattern'
import { hasRemoteMatch } from 'next/dist/shared/lib/match-remote-pattern'
import config from '../next.config.js'

describe('review image optimizer boundary', () => {
  it('serves the real bundled logos while rejecting untrusted decoder inputs through Next’s matcher', () => {
    for (const pathname of [
      '/brand/rapidrounds-metallic.png',
      '/brand/rapidrounds-metallic-soft.webp',
    ]) {
      expect(existsSync(resolve('public' + pathname)), pathname).toBe(true)
      expect(
        hasLocalMatch(config.images.localPatterns, pathname),
        pathname
      ).toBe(true)
    }
    for (const pathname of [
      '/api/item-feedback',
      '/brand/unreviewed-upload.svg',
      '/brand/rapidrounds-metallic.png?source=untrusted',
    ])
      expect(
        hasLocalMatch(config.images.localPatterns, pathname),
        pathname
      ).toBe(false)
    for (const source of [
      'https://untrusted.example/decoder-input.svg',
      'https://127.0.0.1/private.png',
      'https://rapidrounds-cjis-review-git-aee10c-benjamin-cliffords-projects.vercel.app/api/item-feedback',
    ])
      expect(
        hasRemoteMatch([], config.images.remotePatterns, new URL(source)),
        source
      ).toBe(false)
  })
})
