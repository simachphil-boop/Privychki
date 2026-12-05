import { useEffect, useRef } from 'react'
import type { Character, Mood } from './design'
import { paintAvatar } from './draw'

export function CharacterArt({ character, mood = 'calm', size = 140 }: { character: Character; mood?: Mood; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) void paintAvatar(ref.current, character, mood).catch(() => {})
  }, [character, mood])
  return <canvas ref={ref} aria-hidden="true" style={{ width: size, height: size, display: 'block' }} />
}
