import { JOKES } from './jokes'
import { MEMES } from './memes'
import type { ContentMode } from '../utils/gameConfig'

export type JokeCategory = 'Dad joke' | 'Funny question' | 'Programming' | 'School & college' | 'Silly' | 'Unexpected punchline'

export interface Joke {
  kind: 'joke'
  id: string
  category: JokeCategory
  setup: string
  punchline: string
}

export interface Meme {
  kind: 'meme'
  id: string
  emoji: string
  top: string
  bottom: string
  /** Tailwind gradient classes for the meme panel background */
  gradient: string
}

export type ContentItem = Joke | Meme

/** Deterministic PRNG so the daily challenge has the same order for everyone. */
function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A shuffled deck that never repeats an item within one game session. */
export const CONTENT_COUNTS = { jokes: JOKES.length, memes: MEMES.length }

export class ContentDeck {
  private deck: ContentItem[]
  private readonly source: ContentItem[]

  /** @param seed if given, the order is deterministic (daily challenge). */
  constructor(mode: ContentMode, seed?: string) {
    this.source = mode === 'memes' ? MEMES : JOKES
    // pop() takes from the end, so reverse to make the seeded order read naturally.
    this.deck = seed ? shuffle(this.source, seededRandom(seed)).reverse() : shuffle(this.source)
  }

  next(): ContentItem {
    // Only reshuffles if a session somehow outlasts the whole deck.
    if (this.deck.length === 0) this.deck = shuffle(this.source)
    return this.deck.pop()!
  }
}
