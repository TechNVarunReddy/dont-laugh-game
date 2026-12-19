import type { Joke, JokeCategory } from './content'

const j = (id: number, category: JokeCategory, setup: string, punchline: string): Joke => ({
  kind: 'joke',
  id: `j${id}`,
  category,
  setup,
  punchline,
})

export const JOKES: Joke[] = [
  // Dad jokes
  j(1, 'Dad joke', 'I\'m reading a book about anti-gravity.', 'It\'s impossible to put down.'),
  j(2, 'Dad joke', 'Why don\'t eggs tell jokes?', 'They\'d crack each other up.'),
  j(3, 'Dad joke', 'I used to hate facial hair...', 'but then it grew on me.'),
  j(4, 'Dad joke', 'What do you call a fake noodle?', 'An impasta.'),
  j(5, 'Dad joke', 'Why did the scarecrow win an award?', 'He was outstanding in his field.'),
  j(6, 'Dad joke', 'I only know 25 letters of the alphabet.', 'I don\'t know y.'),
  j(7, 'Dad joke', 'What do you call a bear with no teeth?', 'A gummy bear.'),
  // Funny questions
  j(8, 'Funny question', 'If you drop soap on the floor, is the floor clean...', 'or is the soap dirty?'),
  j(9, 'Funny question', 'Why is it called a "building"', 'if it\'s already built?'),
  j(10, 'Funny question', 'If a vampire bites a zombie...', 'does the vampire get food poisoning?'),
  j(11, 'Funny question', 'Do fish ever get thirsty?', 'And if they do... how would they even know?'),
  j(12, 'Funny question', 'If you try to fail and succeed...', 'which one did you do?'),
  // Programming
  j(13, 'Programming', 'Why do programmers prefer dark mode?', 'Because light attracts bugs!'),
  j(14, 'Programming', 'How many programmers does it take to change a light bulb?', 'None. That\'s a hardware problem.'),
  j(15, 'Programming', 'A SQL query walks into a bar, walks up to two tables and asks...', '"Can I join you?"'),
  j(16, 'Programming', 'Why did the developer go broke?', 'Because he used up all his cache.'),
  j(17, 'Programming', 'There are 10 types of people in the world:', 'those who understand binary and those who don\'t.'),
  j(18, 'Programming', 'My code doesn\'t work and I have no idea why.', 'My code works and I have no idea why.'),
  j(19, 'Programming', 'Why do Java developers wear glasses?', 'Because they don\'t C#.'),
  // School & college
  j(20, 'School & college', 'Why did the student eat his homework?', 'The teacher said it was a piece of cake.'),
  j(21, 'School & college', 'Teacher: "Why are you late?" Student: "Because of the sign."', 'Teacher: "What sign?" Student: "The one that says School Ahead, Go Slow."'),
  j(22, 'School & college', 'College is the only place where you pay thousands of dollars...', 'to be told you should have read the syllabus.'),
  j(23, 'School & college', 'Why was the math book sad?', 'It had too many problems.'),
  j(24, 'School & college', 'My group project had four members.', 'Me, me at 3 AM, me panicking, and the guy who added his name.'),
  j(25, 'School & college', 'What\'s a pirate\'s worst subject?', 'Arrrrt. (Just kidding - it\'s the C\'s.)'),
  // Silly
  j(26, 'Silly', 'What do you call a sleeping dinosaur?', 'A dino-snore.'),
  j(27, 'Silly', 'Why can\'t a nose be 12 inches long?', 'Because then it would be a foot.'),
  j(28, 'Silly', 'What did one ocean say to the other ocean?', 'Nothing. It just waved.'),
  j(29, 'Silly', 'Why did the cow go to outer space?', 'To visit the moooon.'),
  j(30, 'Silly', 'What do you call a pile of cats?', 'A meow-ntain.'),
  j(31, 'Silly', 'Why don\'t skeletons fight each other?', 'They don\'t have the guts.'),
  // Unexpected punchlines
  j(32, 'Unexpected punchline', 'I told my wife she was drawing her eyebrows too high.', 'She looked surprised.'),
  j(33, 'Unexpected punchline', 'I asked the librarian if they had books about paranoia.', 'She whispered, "They\'re right behind you."'),
  j(34, 'Unexpected punchline', 'My therapist says I have a preoccupation with vengeance.', 'We\'ll see about that.'),
  j(35, 'Unexpected punchline', 'I have a joke about construction...', 'but I\'m still working on it.'),
  j(36, 'Unexpected punchline', 'Parallel lines have so much in common.', 'It\'s a shame they\'ll never meet.'),
  j(37, 'Unexpected punchline', 'I\'m on a seafood diet.', 'I see food, and I eat it.'),
  j(38, 'Unexpected punchline', 'I bought the world\'s worst thesaurus.', 'Not only is it awful, it\'s awful.'),
]
