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

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A shuffled deck that never repeats an item within one game session. */
export class ContentDeck {
  private deck: ContentItem[]
  private readonly source: ContentItem[]

  constructor(mode: ContentMode) {
    this.source = mode === 'memes' ? MEMES : JOKES
    this.deck = shuffle(this.source)
  }

  next(): ContentItem {
    // Only reshuffles if a session somehow outlasts the whole deck.
    if (this.deck.length === 0) this.deck = shuffle(this.source)
    return this.deck.pop()!
  }
}
