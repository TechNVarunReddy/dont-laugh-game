import type { Meme } from './content'

// Original text + emoji memes (no third-party images), rendered as styled cards.
const m = (id: number, emoji: string, top: string, bottom: string, gradient: string): Meme => ({
  kind: 'meme',
  id: `m${id}`,
  emoji,
  top,
  bottom,
  gradient,
})

export const MEMES: Meme[] = [
  m(1, '🐶', 'Me: I\'ll sleep early tonight', 'Also me at 3 AM: watching how bridges are built', 'from-amber-500/40 to-orange-700/40'),
  m(2, '🧑‍💻', 'It works on my machine', 'Then we\'ll ship your machine', 'from-sky-500/40 to-indigo-700/40'),
  m(3, '🦆', 'Nobody:', 'The duck at 6 AM: QUACK.', 'from-yellow-400/40 to-lime-600/40'),
  m(4, '🍕', 'Diet starts Monday', 'Which Monday? Don\'t worry about it.', 'from-red-500/40 to-rose-800/40'),
  m(5, '🐢', 'My Wi-Fi when I\'m downloading a game', 'Doing its absolute best', 'from-emerald-500/40 to-teal-800/40'),
  m(6, '😐', 'When someone says "no offense"', 'and then says the most offensive thing', 'from-slate-400/40 to-slate-700/40'),
  m(7, '🧦', 'The washing machine:', 'Takes one sock as payment', 'from-fuchsia-500/40 to-purple-800/40'),
  m(8, '🐱', 'Cat: knocks glass off table', 'Cat: looks at you like YOU did it', 'from-orange-400/40 to-amber-800/40'),
  m(9, '📱', 'Phone at 1%: survives 3 hours', 'Phone at 30%: dies instantly', 'from-cyan-500/40 to-blue-800/40'),
  m(10, '🥔', 'Me trying to look busy', 'when the boss walks past', 'from-stone-400/40 to-stone-700/40'),
  m(11, '🐧', 'Penguins:', 'Wearing a tuxedo to every occasion since forever', 'from-blue-400/40 to-slate-800/40'),
  m(12, '🦖', 'T-Rex trying to make the bed', 'every single morning', 'from-green-500/40 to-emerald-900/40'),
  m(13, '🍝', 'Me: I\'ll cook just a little pasta', 'The pasta: feeds a family of nine', 'from-yellow-500/40 to-orange-800/40'),
  m(14, '🔔', '"Reply all" button', 'The most dangerous button in any office', 'from-violet-500/40 to-indigo-900/40'),
  m(15, '🦥', 'Me on Monday morning', 'Loading... please wait... still loading...', 'from-lime-500/40 to-green-800/40'),
  m(16, '🐝', 'Bee: makes honey all summer', 'Humans: thanks, we\'ll take that', 'from-amber-400/40 to-yellow-800/40'),
  m(17, '🧠', 'My brain in the shower:', 'Every argument I\'ll never actually have', 'from-pink-500/40 to-fuchsia-800/40'),
  m(18, '🐟', 'Goldfish: 3 second memory', 'Me walking into a room: same', 'from-orange-500/40 to-red-800/40'),
  m(19, '🎧', 'Me: puts on headphones', 'My family: perfect time to ask me 47 questions', 'from-indigo-500/40 to-blue-900/40'),
  m(20, '🦉', 'Owls staying up all night', 'like it\'s a personality trait', 'from-purple-500/40 to-slate-900/40'),
  m(21, '🧊', 'Ice cube tray in the freezer', 'Empty. Put back empty. By whom?', 'from-sky-400/40 to-cyan-800/40'),
  m(22, '🐌', 'Snail: finally reaches the finish line', 'The race ended in 2019', 'from-teal-400/40 to-emerald-800/40'),
]
