/**
 * Help for every round of every chamber, keyed by step id: a nudge, then the method, then the answer.
 * The last line must always be enough to finish the round. Rounds are in the order the chamber plays them.
 */
export const HINTS: Record<string, string[][]> = {
  // English
  stand: [['Ask two things of each stone: who is it about, and what did they do?', 'Words like “because” and “that” make a group of words lean on something else. An -ing word alone is not a full verb.', 'Remove “Because,” remove “that,” keep “froze” and “glows,” and change “running” to “ran.”']],
  joints: [['Both slabs are complete sentences. A lone comma is too weak to hold two of them.', 'Look for a period, a semicolon, or a comma together with a word like “and.” “However” cannot join sentences by itself.', 'Four joints hold: the period, the semicolon, “, and” and “; however,”. Send your cat across each one.']],
  lean: [
    ['Read the left slab aloud by itself. Does it feel finished?', '“Although” makes the left slab lean, so nothing that needs two full sentences will work here.', 'Use the plain comma.'],
    ['Now the leaning part comes second. Read the whole sentence without a pause.', 'When “because…” comes second, it rests on the sentence before it.', 'Choose (nothing).'],
  ],
  lift: [
    ['Which words only tell you more about the guardian?', 'What stays behind must still be a sentence: “The guardian opened the gate.”', 'Put one comma after “guardian” and one after “Siamese,” then lift.'],
    ['Compare “Cats that skip breakfast grow cranky” with “Cats grow cranky.” Do they mean the same thing?', 'If taking words out changes the meaning, they are essential, and essential words take no commas.', 'Choose No commas.'],
  ],
  slash: [
    ['Which words only describe the box?', '“Of old maps” begins with “of,” so it is a vine. That leaves one box.', 'Slash “of old maps,” then choose “is.”'],
    ['What is doing the leading?', '“Near the frozen gate” only says where. That leaves the prints, and there are several.', 'Slash “near the frozen gate,” then choose “lead.”'],
    ['One word here means “one at a time.”', '“Of the seven guardians” is a vine. “Each” is always singular.', 'Slash “of the seven guardians,” then choose “has.”'],
    ['There are two vines this time.', '“Along with” adds company but does not join the subject. That leaves one captain.', 'Slash “along with her sailors” and “from the northern isles,” then choose “waits.”'],
    ['The vine can grow at the front.', '“Behind the waterfalls” says where. What is hiding there?', 'Slash “Behind the waterfalls,” then choose “hides.”'],
  ],
  post: [
    ['Swap in “it is” and read it aloud.', '“The cat licked it is paw” fails, so there is no apostrophe.', 'Send it to “its.”'],
    ['Swap in “it is” and read it aloud.', '“It is too cold to swim” works.', 'Send it to “It’s.”'],
    ['Whose map is it?', '“There” is a place and “they’re” means “they are.” You need the one that shows owning.', 'Send it to “their.”'],
    ['Swap in “they are” and read it aloud.', '“They are waiting by the gate” works.', 'Send it to “They’re.”'],
    ['How many cats own this tail?', 'One owner: write the owner, “cat,” then add ’s.', 'Send it to “cat’s.”'],
    ['How many cats own these tails?', 'Six owners: write “cats” first, then add the apostrophe after it.', 'Send it to “cats’.”'],
    ['Does anything in this sentence belong to the cats?', 'No owning means no apostrophe. It is only more than one cat.', 'Send it to “cats.”'],
    ['Swap in “who is” and read it aloud.', '“She knew who is cape it was” fails, so you need the owning word.', 'Send it to “whose.”'],
    ['Swap in “who is” and read it aloud.', '“Who is climbing the tower?” works.', 'Send it to “Who’s.”'],
  ],
  vane: [
    ['Look for a word that names a time, or a verb that is already set.', '“Last winter” is over, and “froze” is past. Match them.', 'Tap “winter,” then choose “waited.”'],
    ['Which word tells you this happens again and again?', '“Every morning” is a habit, and “opens” is present. Match them.', 'Tap “Every,” then choose “lights.”'],
    ['Two things happened. Which came first?', 'The bell rang in the past, and the escape was already over. The earlier of two past events takes “had.”', 'Tap “rang,” then choose “had escaped.”'],
    ['What does “since” say about when it started, and whether it stopped?', 'It began in 2019 and still goes on. “Has” plus a verb links past to present.', 'Tap “Since,” then choose “has sung.”'],
  ],
  balloon: [
    ['Three single words here all mean the same thing.', 'Keep just one of “small,” “little” and “tiny.” Then ask whether “in size” adds anything.', 'Throw off “small,” “little” and “in size.”'],
    ['Can you begin something second?', '“Began” already means first, so “first” and “to start” can go. Two of the phrases tell the same time.', 'Throw off “first,” “to start” and “six in the morning.”'],
    ['What does “annual” mean?', '“Annual” and “held every year” say the same thing. So do “returns,” “back” and “again.”', 'Throw off “held every year,” “back” and “again.”'],
  ],
  rails: [
    ['After six hundred years standing, would you expect it to fall in an afternoon?', 'The second idea goes against the first, so turn back. You need a word that means “but.”', 'Lay Turn back, then choose “Yet.”'],
    ['Why did the river rise?', 'The rain made it happen, so the track runs downhill. You need a word that means “as a result.”', 'Lay Downhill, then choose “Consequently.”'],
    ['Do these two ideas disagree, or does one illustrate the other?', 'Cracking shells with stones is one way of using tools. You need a word that introduces an example.', 'Lay Straight on, then choose “For instance.”'],
    ['With no sign and no website, would you expect a long line?', 'It is a surprise, so turn back. You need a word that means “despite that.”', 'Lay Turn back, then choose “Even so.”'],
    ['Would thirty rejections make you expect a million sales?', 'It is a reversal, so turn back. Only one choice has a word that marks contrast.', 'Lay Turn back, then choose “Eventually published, however.”'],
  ],
  mud: [
    ['Who is muddy here, and who comes right after the comma?', 'The writer means the cat is muddy, so “the cat” must come straight after the comma.', 'Choose “the cat was not allowed on the sofa.”'],
    ['Which of these can be hungry?', 'The cat was hungry, so “the cat” must come straight after the comma.', 'Choose “the cat finished the pie in seconds.”'],
    ['What does the writer want to glow?', 'The sofa should glow, so “the painted sofa” must come straight after the comma.', 'Choose “the painted sofa startled the cat.”'],
  ],
  // Math
  ramp: [['Look at the beam: how far across does it go for each step up?', 'It goes 2 across for every 1 up, so the run must be twice the rise.', 'Set rise 1 and run 2, then rise 2 and run 4, then rise 3 and run 6.']],
  light: [
    ['The blue dot shows where the beam crosses the vertical axis. Only one dial moves it.', 'b must be 1 to reach (0, 1). From there to (2, 5) is 4 up and 2 across. What is 4 ÷ 2?', 'Set m to 2 and b to 1.'],
    ['From (−2, 3) to (4, 0), how far down and how far across?', 'It drops 3 while going 6 across, so m is −3/6. Set that first, then slide b until both light up.', 'Set m to −1/2 and b to 2.'],
    ['How far up or down is it from one crystal to the other?', 'No change in height means m is 0. Then b is simply the height of the crystals.', 'Set m to 0 and b to −2.'],
  ],
  tales: [
    ['How many coins have you paid before the ferry moves?', 'The start is what you pay at mile 0. The change is what you pay for every mile.', 'Set the start to 3 and the change to 2.'],
    ['“Now” means hour 0.', 'The start is the fish you have now. The change is the fish you gain each hour.', 'Set the start to 1 and the change to 1.5.'],
    ['Does the candle get taller or shorter?', 'It starts at 9 inches and loses 2 every hour. A loss is a negative change.', 'Set the start to 9 and the change to −2.'],
  ],
  bench: [
    ['The −3 is beside the x term, and the 4 is multiplying x. Undo what is beside it first.', 'Adding undoes subtracting. After that, dividing undoes multiplying.', 'Add 3 to both sides, then divide both sides by 4.'],
    ['5x and 2x are both x terms, so they can become one.', 'Combine them, then undo the −4, then undo the multiplying.', 'Combine 5x and 2x, add 4 to both sides, then divide both sides by 7.'],
    ['Open the brackets so that the terms are free to move.', 'After Distribute, take 2x from both sides so that x is only on the left.', 'Distribute, subtract 2x from both sides, then subtract 6 from both sides.'],
    ['Treat 3x as if it were a plain number. It is beside the 2y.', 'Move the 3x away first, then deal with the 2.', 'Subtract 3x from both sides, then divide both sides by 2.'],
  ],
  mirror: [
    ['Parallel beams are equally steep. The blue one climbs 2 for every 1 across.', 'Any rise that is twice your run will do.', 'Set rise 2 and run 1.'],
    ['Blue goes 1 across and 2 up. Picture that triangle tipped over by a quarter turn.', 'When it tips, across and up trade places, and a climb becomes a fall. So use 2 across and 1 down.', 'Set rise −1 and run 2.'],
    ['Blue falls, so your beam has to climb. That makes your rise positive.', 'Blue goes 4 across and 3 down. Trade the two numbers: 3 across and 4 up.', 'Set rise 4 and run 3. The slopes are −3/4 and 4/3.'],
  ],
  seesaw: [
    ['Which way does the beam tip? Slide the basket the other way.', 'Measure from 6. The basket at 2 pulls 4 one way, and the one at 8 pulls 2 back. You need 2 more.', 'Slide the basket to 8.'],
    ['Two baskets already sit exactly on the average. Only one is off.', 'The basket at 7 is 2 above the average, so yours must be 2 below it.', 'Slide the basket to 3.'],
    ['Five scores with an average of 5 must add up to what?', '5 × 5 = 25. The four scores add up to 17.', 'Slide the basket to 8.'],
    ['Four baskets with an average of 4 must add up to what?', '4 × 4 = 16. You already have 3 + 9 = 12, so your two share the other 4.', 'Slide both baskets to 2.'],
  ],
  gates: [
    ['How many fish must you gain, and what part of 40 is that?', 'You gain 20, which is half of 40.', 'Choose +50%.'],
    ['Try +25% and look at the new amount. What do you now have to lose?', '100 becomes 125. To get back you lose 25 out of 125, which is one fifth.', 'Choose +25% and −20%.'],
    ['One gate has to raise 80 past 90, and the other brings it back down.', '80 raised by 50% is 120. How much of 120 must go to leave 90?', 'Choose +50% and −25%.'],
  ],
  marbles: [
    ['1/3 means one blue in every three marbles.', 'If the 4 blues are one third, there are 4 × 3 = 12 marbles in all.', 'Set red to 8.'],
    ['If it is not red, it is blue.', '3/5 of 10 marbles is 6, so 6 are blue and the rest are red.', 'Set red to 4 and blue to 6.'],
    ['Keep 5 marbles in all, change the colors, and watch the fraction under the dials.', 'With 3 reds: 3/5 for the first draw, then 2/4 for the second. Multiply them.', 'Set red to 3 and blue to 2.'],
  ],
  rope: [
    ['Square the two short sides and add them.', '9 + 16 = 25. Which number times itself makes 25?', 'Set the rope to 5.'],
    ['The rope is shorter than walking out and then up.', '25 + 144 = 169. Which number times itself makes 169?', 'Set the rope to 13.'],
    ['The rope is the longest side, and you already know it.', '100 − 36 = 64. Which number times itself makes 64?', 'Set the height to 8.'],
  ],
  corner: [
    ['Sine is opposite ÷ hypotenuse. Stand at a corner and read the colored names.', 'For 3/5, the side across from you must be 3.', 'Stand at corner A.'],
    ['Tangent is opposite ÷ adjacent.', 'From B, the side across from you is 4 and the one beside you is 3.', 'Put 4 on top and 3 on the bottom.'],
    ['Cosine is adjacent ÷ hypotenuse.', 'From A, the short side beside you is 12. The hypotenuse is the longest side.', 'Put 12 on top and 13 on the bottom.'],
    ['Cosine is adjacent ÷ hypotenuse, so the side beside you must be 5.', 'Stand at each corner and look for the word “adjacent” on the 5.', 'Stand at corner B.'],
  ],
  lob: [
    ['Read the numbers under the two bowls.', 'One bowl is left of zero, so its number is negative.', 'Set the bowls to −3 and 2.'],
    ['Watch the bottom line of the formula as you move the dials. Make it match the equation.', 'You need two numbers that multiply to 10 and add to 7. Try the pairs that make 10.', 'Set the bowls to 2 and 5.'],
    ['The −12 means one bowl is left of zero and one is right of it.', 'Pairs that make 12: 1 and 12, 2 and 6, 3 and 4. Which pair is 1 apart?', 'Set the bowls to −3 and 4.'],
    ['The highest point is exactly halfway between the bowls.', 'From 1 to 4 is 3 steps. Go 3 more.', 'Set the bowls to 1 and 7.'],
  ],
  unwrap: [
    ['The square is already alone on its side.', 'A square root undoes a square. It gives two equations, one for + and one for −.', 'Use √ of both sides, then add 3 to both sides of each equation.'],
    ['One side is already 0, so look for a product.', 'You need two numbers that multiply to −14 and add to −5.', 'Use Factor, then Split, then move each number across.'],
    ['Squaring undoes a square root.', 'Square both sides first. The 3 comes out from under the root.', 'Square both sides, then subtract 3 from both sides.'],
    ['Square both sides, and an x² appears.', 'With x² and x together, get 0 on one side, then factor.', 'Square both sides, subtract x and 6 from both sides, factor, then split.'],
  ],
  // Reading
  jobs: [
    ['Which words repeat the same idea? Trusted, polished, dial.', 'This paragraph sets up what Ines believes before anything changes.', 'Choose “Shows what Ines has always relied on.”'],
    ['Who appears here for the first time?', 'She says it is temporary, but she buys a second bowl.', 'Choose “Brings in a newcomer she pretends not to care about.”'],
    ['The barometer says one thing. What does the cat say?', 'Two signals disagree, and she has to act on one of them.', 'Choose “Forces her to choose between two signals.”'],
    ['What has she stopped doing by the end?', 'Compare it with paragraph 1. She no longer polishes the brass, and she gives the cat the sun.', 'Choose “Reveals how she has changed.”'],
  ],
  proof: [
    ['Look for something she does that does not fit what she says.', 'In paragraph 2 she calls the arrangement temporary. What does she buy?', 'Tap the sentence that ends “and bought a second bowl.”'],
    ['Find the line where the barometer gives its forecast.', 'It is near the start of paragraph 3, on the last night of November.', 'Tap “Fair, it promised.”'],
    ['What did she do to the barometer every Sunday? Has that changed?', 'Look in paragraph 4 for the polishing she skipped.', 'Tap the sentence that ends “or the one before.”'],
  ],
  leap: [
    ['Look for the word “early” in paragraph 3.', 'She lit the lamp “two hours early.” That is the same claim.', 'It holds.'],
    ['Read the sentences just before she climbs the stairs.', 'She taps the barometer and stands “a long moment.” She is weighing it.', 'It holds.'],
    ['What do the captains actually say?', 'They only ask how she had known. Nothing shows them thinking of the cat.', 'It sinks.'],
    ['What does she do in the same moment as she says it?', 'The barometer was wrong, and she gives the cat the sunny place as she speaks.', 'It holds.'],
    ['Does the passage say anything about what she will do later?', 'She polishes it less, but nothing suggests she will throw it out.', 'It sinks.'],
  ],
  ring: [['A main idea covers all four stones and nothing beyond them.', 'Two of these fit only one paragraph. One is about all animals and all people, which no single story can prove.', 'Choose “A keeper who trusts only instruments learns to trust another way of knowing.”']],
  rings: [
    ['Which passage talks about visitors?', 'A says a museum “would bring visitors in the lean months.” B never mentions earning money.', 'Drop it into Only A.'],
    ['Look for “plank” in A and “crumbling” in B.', 'A says the currents carry off planks. B says nobody disputes that she is crumbling.', 'Drop it into Both.'],
    ['Look for eels.', 'Eels, corals and cod are all in B. A mentions no living things.', 'Drop it into Only B.'],
    ['Look at the last sentence of each passage.', 'A fears “forgetting.” B says her story “is being continued.”', 'Drop it into Both.'],
    ['Which passage compares the cost with something?', 'B says it would cost more than two years of schools. A never gives a price.', 'Drop it into Only B.'],
    ['Both passages mention glass. Does either one mention selling it?', 'Neither author talks about a sale.', 'Drop it into Neither.'],
  ],
  tone: [
    ['Look for words that praise or complain.', 'Try “pleasant” and “forgives.” There is praise with one complaint, so the feeling is warm but not strong.', 'Tap “pleasant” and “forgives,” then set Mildly pleased.'],
    ['The writer never says “amazing.” Which details show it?', 'Try “one” afternoon and a “bent” fork. That is real praise, but not worship.', 'Tap “one” and “bent,” then set Admiring.'],
    ['Read it as if somebody were raising an eyebrow.', 'Try “very” and “ever.” It is a polite jab, so cold but not raging.', 'Tap “very” and “ever,” then set Critical.'],
    ['Try to find a word that praises or blames.', 'Streets, months and questions are plain facts. Sometimes there is no feeling to find.', 'Press The air is still, then set Neutral.'],
  ],
  keys: [
    ['The word “then” says something changed. What did the captain do first?', 'Read it with each key. You can weigh an idea and then decide against it.', 'Try “considered.”'],
    ['Everything after the colon explains the word.', 'Her whole answer was two words and a nod. How long is that?', 'Try “brief.”'],
    ['“Though” sets the engineers against the town, which liked the plan.', 'So the engineers did not fully like it.', 'Try “doubts.”'],
    ['Look at “only those.” Is his faith whole or partial?', 'He trusts some machines and not others, so his faith has limits.', 'Try “limited.”'],
  ],
  // Science
  graph: [
    ['Sunbells are the gold crystals.', 'Walk along the row and compare the gold numbers: 1, 4, 9, 16, 22, 17.', 'Walk to 25 °C and lock it in.'],
    ['Frostbells are the blue crystals. This time you know the height and need the temperature.', 'Walk along until the blue number reads 14.', 'Walk to 10 °C and lock it in.'],
    ['At each stop, subtract the smaller number from the larger.', 'The gaps are 7, 10, 9, 4, 16 and 15.', 'Walk to 20 °C and lock it in.'],
  ],
  fair: [
    ['The question is only about light. What else is different between the pots?', 'Water and soil must be the same in both pots. Light must be different.', 'Pot A: Shade, 1 cup, Loam. Pot B: Sun, 1 cup, Loam.'],
    ['Now the question is only about water.', 'Light and soil must be the same in both pots. Water must be different.', 'Pot A: Shade, 1 cup, Loam. Pot B: Shade, 3 cups, Loam.'],
  ],
  trend: [
    ['5 lies between 4 and 6. What are their glows?', 'They are 10 and 14, and 5 is exactly halfway.', 'Set the ring at 12.'],
    ['How much does the glow rise for every 2 crystals?', 'It rises by 4 each time. The last reading is 18.', 'Set the ring at 22.'],
    ['It does not add the same amount each time. Compare each number with the one before.', '1, 2, 4, 8: each one is double the last.', 'Set the ring at 16.'],
  ],
  scales: [
    ['Which scholar says that disturbing the water matters?', 'Ash says the plankton flash when they are disturbed. Oars disturb the water.', 'Choose Supports Ash.'],
    ['Which scholar’s idea needs sunlight?', 'Vesper’s stones charge up in the sun. After cloudy days they would be empty.', 'Choose Supports Vesper.'],
    ['There are no stones in this jar.', 'It glows without stones, when shaken. Only one of the two ideas predicts that.', 'Choose Supports Ash.'],
    ['Does either scholar say anything about depth?', 'It is true, but it does not help or hurt either idea.', 'Choose Neither.'],
    ['There is no water here, and nothing alive.', 'The stone glows by itself after a day in the sun.', 'Choose Supports Vesper.'],
  ],
  dive: [
    ['Start with Figure 2, because it is the one that shows bubble size.', 'In Figure 2, size 6 is at pressure 2. Now find pressure 2 in Figure 1.', 'Set pressure 2 and depth 10 m.'],
    ['Go to Figure 2 first, then Figure 1.', 'In Figure 2, size 3 is at pressure 4. Now find pressure 4 in Figure 1.', 'Set pressure 4 and depth 30 m.'],
    ['Figure 2 gives you the pressure. Figure 1 stops too soon, so carry its line on.', 'Size 2 is at pressure 6. Figure 1 reaches 5 at 40 m and climbs by 1 every 10 m.', 'Set pressure 6 and depth 50 m.'],
  ],
  wheel: [
    ['Three readings can be enough if they are far apart.', 'Take readings at 0, 5 and 10, then read them from left to right.', 'Read 0, 5 and 10. They only go up: Rises as you turn.'],
    ['Spread your readings out again.', 'Take readings at 0, 5 and 10. Does the output ever go back up?', 'Read 0, 5 and 10. They only go down: Falls as you turn.'],
    ['Be sure to test the middle as well as both ends.', 'Take readings at 0, 5 and 10. Which one is the highest?', 'Read 0, 5 and 10. The middle is highest: Rises, then falls.'],
    ['Compare the biggest and smallest readings. Is the difference large?', 'Everything stays near 4, sometimes a little up and sometimes a little down.', 'Read 0, 5 and 10. There is no direction: No relationship.'],
  ],
  brew: [
    ['Testing one ingredient at a time is too slow for two tests. You can put in more than one.', 'Brew two together. Whatever happens, only two suspects are left. Then brew one of those two by itself.', 'Brew Moss with Salt. If it glows, brew Moss alone next. If it stays dark, brew Petal alone next. The notebook then leaves only one answer.'],
    ['Start with everything except one ingredient.', 'If leaving something out turns the potion dark, the glow needed it.', 'Use four tests, and leave out a different ingredient each time. The two that turn it dark are the pair.'],
  ],
  // Math 4
  machine: [
    ['Feed it 0. What comes out then?', '0 gives 3, so 3 is what it adds. Now feed it 1 and 2 and see how fast the answers grow.', 'They grow by 2 each time, so it doubles the number and then adds 3.'],
    ['Feed it 0 first, then 3 and −3.', '3 and −3 give the same answer. Which of the three starts would do that?', 'It squares the number and then adds −2.'],
    ['The last thing the machine does is take away 4. What was there just before that?', '11 + 4 = 15, and 15 is three times the number that went in.', 'Feed it 5, because 3 · 5 − 4 = 11.'],
    ['49 is a perfect square. Which machine probably made it, right at the end?', 'If g runs last, f must hand it a 7. What plus 3 makes 7?', 'Run f first and feed it 4. Then 4 + 3 = 7 and 7² = 49.'],
  ],
  stalls: [
    ['Both baskets already hold the same number of fish.', 'Take the smaller from the bigger as they are. Two bells for 10 coins are left.', 'A bell costs 5 and a fish costs 2.'],
    ['The lower basket has 3 fish and the top one has 1. Make them match.', 'Buy the top basket 3 times, then take away. Five bells cost 15 coins.', 'A bell costs 3 and a fish costs 5.'],
    ['There are 2 fish in one basket and 3 in the other. Both can become 6.', 'Buy the top basket 3 times and the lower one 2 times, then take away. Five bells cost 25 coins.', 'A bell costs 5 and a fish costs 4.'],
    ['Try to make the fish match, and watch the bells.', 'Buy the top basket 2 times, then take away. All the goods cancel, but not the coins.', 'Buy the top one 2 times, take away, and choose “impossible.”'],
  ],
  forge: [
    ['The small number only says how many gems there are.', 'Put the stack of 2 on top of the stack of 3 and count.', 'Set it to 5.'],
    ['Squared means the whole stack, times itself.', 'That is two stacks with 3 gems each.', 'Set it to 6.'],
    ['One gem above cancels one gem below.', 'Two pairs cancel, which leaves 3 below the bar. Below the bar counts as negative.', 'Set it to −3.'],
    ['Write it out: 2x² · 2x² · 2x². How many 2s do you see?', 'Multiply those three 2s.', 'Set it to 8.'],
    ['Split 8 into three equal numbers that multiply to 8.', 'Those are 2, 2 and 2. The top of the fraction says to keep two of them, multiplied.', 'Set it to 4.'],
  ],
  // Math 5
  ways: [
    ['Pick one hat. How many capes can go with it?', 'Each hat makes a row of 4 outfits, and there are 3 hats.', '3 × 4 = 12.'],
    ['Decide who stands first. How many kittens are left for second place?', '4 choices, then 3, then 2, then 1. Multiply them.', '4 × 3 × 2 × 1 = 24.'],
    ['The first cat greets 4 others. The second cat has already met the first.', 'The rows get shorter: 4, then 3, then 2, then 1.', '4 + 3 + 2 + 1 = 10.'],
    ['How many colors are left for the second place, and for the third?', '5 choices, then 4, then 3. The order matters, so do not divide.', '5 × 4 × 3 = 60.'],
  ],
  leash: [
    ['Two of the bowls are at the same height. The post is halfway between them.', 'Halfway from −1 to 5 is 2, at height 1. Now count the squares from there to a bowl.', 'Post at 2 across and 1 up, with a leash of 3.'],
    ['Which x makes x + 3 equal zero? That is the center.', 'The center is (−3, 2). The 4 is the radius times itself.', 'Post at −3 across and 2 up, with a leash of 2.'],
    ['The center of a circle is the middle of any diameter.', 'Average the x’s and the y’s to get (1, 1). From there to (4, 5) is 3 across and 4 up.', 'Post at 1 across and 1 up, with a leash of 5.'],
    ['Turn x² − 4x into a square. Half of −4 is −2, so add 4.', '(x − 2)² + (y + 1)² = 4 + 4 + 1 = 9.', 'Post at 2 across and −1 up, with a leash of 3.'],
  ],
  shadow: [
    ['Compare the two shadows, 3 and 12.', '12 is four times 3, so the tower is four times the post.', 'The tower is 8 tall.'],
    ['Every shadow here is 1.5 times as long as the thing that casts it.', 'The post is 2 tall, so its shadow is 3 long. It has to end at 12.', 'Stand 9 steps from the tower.'],
    ['How many old gardens fit along the new width?', 'Three across, and three rows of them.', '3 × 3 = 9.'],
    ['Fill the bottom layer first. How many boxes is that?', 'The bottom layer takes 4 boxes, and there are 2 layers.', '2 × 2 × 2 = 8.'],
  ],
  // Writing 2
  tug: [
    ['Do not pull yet. Which opening admits the part that is true?', 'Then look for the ending that solves the problem of mornings, not one that repeats your view.', '“A later bell would upset some families’ mornings, but schools can open the doors early and start lessons late.”'],
    ['Will practice really finish later? If so, say it.', 'Then find an ending about practice that helps your side.', '“Practice would indeed finish later, yet a rested team needs less time to learn the same play.”'],
    ['“Some” is a very useful word.', 'If only some stay up later, what about everyone else?', '“Some students certainly would, but they would lose nothing, while the rest gained an hour.”'],
  ],
  lens: [
    ['Look for one person and one event.', 'It should end with a result that is about learning.', 'Set the focus to “close,” where Dana fails the quiz.'],
    ['A reader should be able to picture it, and see the danger.', 'Skip the color of the car. Find the moment when lack of sleep mattered.', 'Set the focus to “close,” where the brother nods off at the light.'],
    ['Closer is not always better this time.', 'Stop as soon as you can see what a later bell would change.', 'Set the focus to “near,” with three children and three schools.'],
  ],
  judge: [
    ['Every sentence says the same thing. What is missing?', 'There are no cases, so the weak area is Support.', 'Choose Support, then “one real case and what it shows.”'],
    ['What is each sentence about? Say one word for each.', 'Learning, buses, driving, learning. The weak area is Order.', 'Choose Order, then join the two learning sentences and split off the rest.'],
    ['Say it aloud. Would anyone talk like that?', 'The idea is fine but buried in words. The weak area is Language.', 'Choose Language, then “Tired students learn less than they could.”'],
    ['After reading it, do you know what the writer believes?', 'It reports two sides and takes neither. The weak area is Ideas.', 'Choose Ideas, then “Take a side, and say why its reasons outweigh the other’s.”'],
  ],
  // Writing
  thesis: [['Which position could somebody disagree with?', 'Pick the reason that names something exact, and the limit that gives the other side some credit.', 'Choose “do us more good than harm,” “because they let people go places they would once have avoided” and “as long as we still practice finding our own way.”']],
  fires: [['The words beside each perspective show how far away you are. All three need to be different.', 'Walk right up to one fire. That leaves two. Then lean toward one of those and away from the other.', 'Tap “closer” on One three times, “closer” on Three once, then “away” on Two once.']],
  tower: [['Start with your point. Which block states it?', 'After the point, a reader wants an example, then what it proves, then how it ties back.', 'Stack them: “Navigation apps widen…,” “My grandmother…,” “The app did not make her…,” “What looks like dependence….”']],
  time: [['You need a little time at both ends and most of it in the middle.', 'Try 5 to 11 minutes of planning and 2 to 8 minutes of checking.', 'Set Plan 8, Write 28 and Check 4.']],
  own: [['Write it as you would say it to a friend who disagrees with you.', 'Try this shape: “Although ___, apps do more good than harm because ___.”', 'Begin like this and finish it yourself: “Although some skills fade when we stop using them, navigation apps do more good than harm because they let people…” Keep going until you have 25 words.']],
}
