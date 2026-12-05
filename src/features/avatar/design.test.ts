import { describe, expect, it } from 'vitest'
import { colors, defaultCharacter, readCharacter } from './design'

describe('saved character', () => {
  it('accepts a complete customization and keeps absence for old profiles', () => {
    const sample = { ...defaultCharacter, style: 'pixel', eyes: 'wink', species: 'owl', backdrop: colors[5] }
    expect(readCharacter(sample)).toEqual(sample)
    expect(readCharacter(undefined)).toBeUndefined()
  })

  it('validates option IDs and color values from older or imported profiles', () => {
    expect(readCharacter({ species: 'frog', outfit: 'obsolete', fur: 'url(unsafe)' })).toEqual({
      ...defaultCharacter,
      species: 'frog',
    })
  })
})
