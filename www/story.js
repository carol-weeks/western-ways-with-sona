// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: the story and every training activity. All written for this game.
// An activity is [question, right answer, wrong answer, wrong answer, why the right answer is right].
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var GENDERS = [
  ["man", "A young man", "young man"], ["woman", "A young woman", "young woman"], ["", "I'd rather not say", "young person"]
];
var HOMES = [
  ["a farm town in Iowa", "Iowa"], ["a busy street in Chicago", "Chicago"], ["a mining camp in Colorado", "Colorado"]
];
var OPENING = [
  "The year is 1884, and the Northern Pacific Railroad has only just reached Montana Territory. You step down from the train in Bozeman with one carpetbag and a walking stick you are still learning to use. A few months ago you lost your sight. You are {age} years old, and you wonder what kind of life is left for you.",
  "A warm voice calls your name. \"{name}? I'm Sally, and this is my husband, Samuel. Welcome to Montana!\" A strong hand shakes yours. \"Welcome, {person},\" says Samuel. \"We run the Double S Ranch, out in the Gallatin Valley. Double S, for Sally and Samuel.\" Sally laughs. \"And we are both totally blind, just like you. We have been for years.\"",
  "On the wagon ride, with old Duke the horse pulling steady and sure, Samuel explains. \"We've raised cattle, horses and two children on that ranch. Now we're opening the Double S to folks who've lost their sight, so they can learn the Western ways the way we did: with their hands, their ears and their good sense.\"",
  "\"You'll learn everything,\" Sally promises. \"Finding your way, cooking, raising little ones, caring for animals, training horses with Toby Wells, fixing what breaks, planting, schooling with Miss Hart the school marm, keeping house, and running a ranch. When you've learned it all, you'll graduate. Then you can own a ranch of your own, or take up any honest work you choose.\" The wagon rumbles over a wooden bridge, and Samuel smiles. \"That's the bridge. Home is just past the turn.\""
];
// The eight training areas. Finding Your Way comes first; after that, choose any order.
var AREAS = [
  { id: "way", name: "Finding Your Way", teacher: "Samuel", badge: "Trail Finder", sound: "wind",
    intro: "Samuel walks you out onto the porch. The wind hums through the grass, a windmill creaks, and somewhere a creek is chattering. \"Out here, sound is your map,\" he says. \"Let's learn to read it.\"",
    outro: "You walk from the house to the barn, the well and the corral without a single wrong turn. Samuel slaps you on the back. \"You've got a trail map in your head now. No one can take that from you.\"",
    lessons: [
      ["Blizzards on the plains can hide every sound. How does Samuel make sure anyone can get from the house to the barn in winter?", "A guide rope is tied from the porch post to the barn door.", "Walk fast in a straight line and hope for the best.", "Wait inside until the snow melts in spring.", "Plains ranchers tied ropes between buildings so no one got lost in a whiteout. For a blind rancher, the rope is a road you can hold."],
      ["You are walking to the well with your walking stick. How should you hold it?", "Out in front, sweeping it gently from side to side, a little wider than your shoulders.", "Over your shoulder like a fishing pole.", "Dragging behind you so it won't trip anyone.", "Sweeping the stick ahead of you finds rocks, holes and steps before your feet do."],
      ["Sally says, \"The windmill is your friend.\" Why?", "Its creaking stands north of the house, so it tells you which way you are facing.", "It pumps lemonade for the hands.", "It scares away the coyotes.", "Steady sounds in fixed places are landmarks: the windmill creaks to the north, the creek runs to the east, and the corral gate clanks to the south."],
      ["You need to find the tack room door inside the big barn. What's the best way?", "Trail the wall with your hand and count your steps: twelve steps, then the door with the rope handle.", "Call out until a horse answers you.", "Crawl along the floor on your hands and knees.", "Counting steps and trailing a wall gives you a route you can repeat every day. Samuel ties a rope handle on each door so you know you've found it."],
      ["A hand has left a wheelbarrow in the middle of the path. What is the Double S rule?", "Everything goes back in its place, and nothing is left in a path.", "Step over it and leave it there for the next person.", "Kick it out of the way and keep walking.", "On a blind ranch, a clear path is a safe path. Whoever moves a thing puts it back where it belongs."],
      ["It's cloudy, and you want to know the time. What can you use?", "A touch watch: open the glass and gently feel where the hands point.", "Look up at the sun.", "Guess and hope you aren't late for supper.", "Watches made to be read by touch have been around for many years. Sally carries one on a chain."],
      ["On the way to town in the wagon, how do Sally and Samuel know they have reached the right turn?", "Duke the horse knows the road, and the wooden bridge rumbling under the wheels tells them the turn comes next.", "They read the signpost by the road.", "They let the horses wander wherever they like.", "A well-trained horse learns its routes, and the sound and feel of a road, like a bridge, become landmarks."],
      ["How can a household of blind folks keep from walking into doors?", "Keep every door all the way open or all the way closed, never halfway.", "Paint all the doors bright red.", "Run past doorways as fast as you can.", "A half-open door is the edge you can't find. All the way open or all the way closed is a Double S rule."]
    ] },
  { id: "cook", name: "Cooking", teacher: "Sally", badge: "Biscuit Boss", sound: "fire",
    intro: "Sally ties an apron around you in the cookhouse. The cast-iron cookstove ticks and crackles with a fresh fire. \"A ranch runs on its stomach,\" she says. \"Hungry hands are cross hands. Let's feed them well.\"",
    outro: "The hands come in from the range and eat every last biscuit you baked. Samuel says it's the best supper he's had in a month, and Sally pretends to be offended. \"Well, I suppose I taught you well!\"",
    lessons: [
      ["How does Sally check that the cookstove oven is hot enough for biscuits?", "She holds her hand near the open oven door and counts; if she can only count to about fifteen, it's ready.", "She touches the inside of the oven.", "She waits until smoke pours out.", "The hand-and-count test is an old cook's trick: the hotter the oven, the sooner you have to pull your hand back."],
      ["How do you measure flour when you can't read a measuring cup?", "Use a tin cup you know by feel, and level it off with the back of a knife.", "Pour until it looks about right.", "Use a different cup every time.", "Always using the same cup, leveled off, gives the same amount every time."],
      ["Bacon is frying in the cast-iron skillet. How do you know when to turn it?", "Listen as the sizzle quiets and the smell turns rich and crisp, then turn it with a long fork.", "Wait until it stops making any sound at all.", "Turn it with your fingers.", "Your ears and nose tell you when bacon is ready, and a long fork keeps your fingers away from the hot grease."],
      ["How do you pour hot coffee into a cup without spilling?", "Hook one finger over the rim and stop pouring when you feel the warmth near your fingertip.", "Pour fast until it runs over.", "Hold the cup high above the table.", "A finger over the rim tells you how full the cup is. Blind cooks still use this trick."],
      ["Where do the kitchen knives belong?", "Always in the same knife block, blades down, never loose in the dishpan.", "In the dishwater with the plates.", "Anywhere handy on the counter.", "A knife hidden in soapy water is a cut waiting to happen. Knives have one home, and they go back to it."],
      ["The sugar sack and the salt sack feel the same. How does Sally tell them apart?", "She ties one knot in the sugar sack's string and two knots in the salt's, and tastes a pinch if unsure.", "She hopes for the best.", "She keeps them both in the same sack.", "Marking things by touch, with knots, notches or pins, means you never put salt in the pie."],
      ["A big pot of beans is simmering for the hands. How do you keep them from burning?", "Stir with a long wooden spoon every little while, scraping the bottom, and keep the bubbling gentle.", "Leave them all day without stirring.", "Build the fire as high as it will go.", "A gentle simmer and regular stirring keep beans from sticking and scorching."],
      ["How do you keep the sourdough starter alive?", "Feed it flour and water every day and keep it warm near the stove.", "Bury it in the snow.", "Throw it out every night and start over.", "Ranch cooks guarded their sourdough starter for years. It is alive, and it needs feeding like any other creature."]
    ] },
  { id: "kids", name: "Raising Children", teacher: "Sally and Samuel", badge: "Good Hearted Guardian", sound: "laugh",
    intro: "Little Sam, who is five, tugs at your sleeve, and baby Rose babbles in her cradle. \"Children are the hardest work on any ranch,\" Samuel says, \"and the best.\" Sally hands you the baby. \"Don't worry. We'll show you everything.\"",
    outro: "When Little Sam scrapes his knee, he runs straight to you for a hug, and baby Rose falls asleep on your shoulder. Sally whispers, \"Those two trust you now. That's the highest grade I give.\"",
    lessons: [
      ["How do Sally and Samuel always know where Little Sam is?", "A small brass bell is sewn onto his boot laces, so they can hear him.", "They tie him to a chair.", "They don't try to keep track of him.", "A little bell lets blind parents hear where a child is. The children think it's fun, too."],
      ["Baby Rose feels hot with a fever. What should you do first?", "Keep her cool with a damp cloth, give her sips of water, and send for the doctor if she gets worse.", "Wrap her in every blanket in the house.", "Wait and see in the morning.", "Cooling a feverish child and keeping her drinking is wise, and a doctor should be called if it climbs."],
      ["How do you pin a cloth diaper safely?", "Keep your own fingers between the pin and the baby as you push it through.", "Push the pin straight in, fast.", "Skip the pins entirely.", "With your fingers as a shield, the only one who might get poked is you, never the baby."],
      ["Little Sam asks why his mama and papa can't see. What is a good answer?", "Tell him simply and honestly that their eyes don't work, and that they use their hands, ears and good sense instead.", "Tell him it's a secret.", "Change the subject.", "Children handle the truth well when it's told simply and kindly."],
      ["How can you teach Little Sam his letters when you can't see a page?", "With carved wooden letters he can feel, and raised-dot cards for reading by touch.", "Wait until he goes away to school.", "Don't teach letters at all.", "Reading by touch, with raised letters and raised dots, is how Sally and Samuel learned too."],
      ["Little Sam has wandered toward the creek. How do you find him fast?", "Stop, stay quiet, and listen for his bell, then call his name and have him answer each time.", "Run in circles shouting.", "Wait for him to come home on his own.", "Staying still and listening tells you where the bell is. Teaching a child to answer when called is a lifesaver."],
      ["It's bedtime. What helps children feel safe?", "The same routine every night: a wash, a story, a song and a prayer.", "A different bedtime every night.", "Scary stories about wolves.", "Children rest easy when they know what comes next."],
      ["Little Sam wants to help with the chores. What job fits a five-year-old?", "Gathering eggs with you and carrying the basket carefully.", "Splitting firewood with the axe.", "Driving the wagon to town alone.", "Small, safe jobs teach children to be proud helpers."]
    ] },
  { id: "animals", name: "Caring for Animals", teacher: "Samuel", badge: "Friend of the Herd", sound: "horse",
    intro: "Samuel leads you into the barn. Duke and Biscuit nicker, Daisy the milk cow lows, the hens grumble, and Ranger the ranch dog pushes his cold nose into your hand. \"Animals can't tell you what they need,\" Samuel says, \"so you learn to listen.\"",
    outro: "Duke follows you across the corral like an old friend, Daisy gives a full pail of milk, and Ranger won't leave your side. \"The animals have decided,\" Samuel laughs. \"You're family now.\"",
    lessons: [
      ["You are walking up to a horse. What do you do first?", "Speak softly so the horse knows you're coming, then lay a hand on its shoulder.", "Walk up quietly behind it.", "Clap your hands loudly to say hello.", "Horses startle at surprises, especially from behind. A calm voice and a hand on the shoulder say, a friend is here."],
      ["How do you pick up a horse's hoof to clean it?", "Run your hand down the leg, lean gently on the shoulder, lift, and clean with a hoof pick from heel to toe.", "Yank the leg up quickly.", "Never clean a horse's hooves.", "Leaning on the shoulder shifts the horse's weight so the hoof lifts easily. Clean hooves keep a horse sound."],
      ["How can you tell whether a horse is calm or upset without seeing it?", "Feel and listen: soft breathing and a loose neck mean calm; stamping, snorting and a tight neck mean worried.", "Horses are always calm.", "Ask another horse.", "A horse's breath, sounds and muscles tell you how it feels."],
      ["How do you milk Daisy the cow?", "Sit on the stool at her right side, lean your head on her flank, and squeeze from the top of the teat down.", "Pull on the teat like a rope.", "Milk her from behind.", "Leaning on her side lets you feel if she moves, and squeezing from the top down pushes the milk out gently."],
      ["How do you count the cattle in the corral?", "Let them through a narrow gate one at a time, and drop a pebble in a can for each one.", "Guess by how loud they are.", "Count only the ones that moo.", "A narrow gate and a pebble for each animal gives a true count."],
      ["A cranky hen is sitting on the eggs. How do you gather them?", "Slide your hand gently under her from the side, feel for the eggs, and keep moving slowly.", "Grab the hen and shake her.", "Wait until she leaves the nest forever.", "Slow, gentle hands keep the hen calm and the eggs whole."],
      ["It's winter, and the water trough has frozen over. What do you do?", "Break the ice with an axe every morning so the animals can drink.", "Let them eat snow instead.", "Leave it frozen until spring.", "Animals need water even in the coldest weather. Breaking the ice is a winter morning chore."],
      ["Ranger barks sharply in the night. What might it mean, and what do you do?", "Something may be after the chickens, so take your walking stick and go with a partner to check the henhouse.", "Ignore him and go back to sleep.", "Shout at him to hush.", "A ranch dog's bark is a warning. Going together, carefully, is the safe way to check."]
    ] },
  { id: "horses", name: "Horse Training", teacher: "Toby Wells, the horse trainer", badge: "Horse Gentler", sound: "horse",
    intro: "A tall man with a slow, kind voice leads a young colt into the round pen. \"I'm Toby Wells,\" he says. \"Folks call me the best horse trainer in the valley, but Samuel taught me half of what I know.\" The colt snorts and dances. \"This is Pepper. He's never had a halter on. Let's teach him to trust you, all by feel.\"",
    outro: "By the end of the week, Pepper wears a saddle, stops at a soft \"whoa\" and follows you around the pen like a puppy. Toby laughs. \"I've trained horses for twenty years, and I never saw a colt come around that fast. You've got the gift.\"",
    lessons: [
      ["Toby hands you the lead rope of Pepper, a colt who has never been handled. What do you do first?", "Stand quietly and let Pepper sniff your hand and hear your voice before you ask him for anything.", "Jump on his back right away.", "Shout to show him who's boss.", "A young horse needs to know you are safe before he can learn anything from you."],
      ["How do you get Pepper used to wearing a halter?", "Rub the halter gently over his neck and face, slowly, until he relaxes, then slip it on.", "Throw the halter at him and hope it lands.", "Force it on in one quick grab.", "Going slowly lets a horse learn that the halter won't hurt him."],
      ["Pepper pulls back hard on the lead rope. What do you do?", "Stay calm, keep a steady hold, and ease the pressure the moment he steps toward you.", "Pull back even harder and fight him.", "Let go of the rope and walk away.", "Horses learn from the release of pressure. The moment he gives, you give, and he learns that stepping toward you feels good."],
      ["How do you teach Pepper to stop when you say \"whoa\"?", "Say \"whoa\" in a low, calm voice just as he stops, and praise him every time.", "Scream \"whoa\" after he has already run off.", "Use a different word every day.", "The same calm word, every time, with praise, is how a horse learns what it means."],
      ["How can you tell whether Pepper is paying attention to you, without seeing his ears?", "Rest a hand on his neck: a soft, lowered neck and quiet breathing mean he's listening.", "You can't tell at all.", "Ask Toby to tell you every time.", "A horse's neck and breathing tell you as much as his ears do, if you keep a hand on him."],
      ["It's time for Pepper's first saddle. How do you begin?", "Let him smell and feel the blanket first, then the saddle, and tighten the cinch a little at a time.", "Cinch the saddle tight in one hard jerk.", "Put the saddle on backward to see what he does.", "Taking each step slowly keeps the first saddle from becoming a fight."],
      ["How long should a training lesson with a young horse last?", "Short, and always end on something Pepper did well.", "All day, until he drops from tiredness.", "Only when he is already upset.", "Short lessons that end well leave a horse eager to learn tomorrow."],
      ["Toby says a good horse trainer needs one thing above all. What is it?", "Patience.", "A loud voice.", "A whip.", "Toby says the horse decides how fast training goes. Patience is the whole secret."]
    ] },
  { id: "fix", name: "Fixing Things", teacher: "Samuel", badge: "Fix-It Hand", sound: "hammer",
    intro: "The workshop smells of sawdust and leather. Samuel puts a hammer in your hand. \"On a ranch, something's always broken,\" he says. \"A fence, a wheel, a bridle. If you can fix it, you can keep going.\"",
    outro: "You mend a fence, grease the wagon and stitch a torn bridle all in one afternoon. Samuel runs his fingers over your stitches and whistles. \"Neater than mine,\" he admits. \"Don't tell Sally.\"",
    lessons: [
      ["How do you hammer a nail without hitting your fingers?", "Hold the nail with pliers, or start a small hole with an awl, then tap gently before you swing.", "Hold it with your fingertips and swing hard.", "Use a rock instead of a hammer.", "Pliers or a started hole keep the nail standing while your fingers stay out of the way."],
      ["How do you find the right tool in the workshop?", "Every tool hangs on its own peg, outlined with tacks you can feel.", "Keep all the tools in one big pile.", "Borrow from the neighbor every time.", "A place for every tool, marked by touch, means you can find any tool in a moment."],
      ["A fence post is wobbling loose. How do you fix it?", "Dig around it, stand it straight, pack dirt and stones around it, and stamp it firm.", "Tie it to the next post with string.", "Leave it until it falls over.", "Packing dirt and stones tightly around a straight post sets it firm for years."],
      ["How do you measure a board without a ruler you can read?", "Use a ruler with a notch filed at every inch, or a knotted string, and mark the spot with a scratch.", "Guess by eye.", "Measure once with your hand and hope.", "Notches and knots turn inches into something you can feel."],
      ["How do you mend barbed wire safely?", "Wear thick leather gloves, feel along the wire slowly, and twist in a new piece with fencing pliers.", "Grab the wire bare-handed.", "Pull it tight with your teeth.", "Barbed wire has been spreading across the West since the 1870s, and leather gloves are a must for working it."],
      ["The wagon wheel squeaks and groans. What do you do?", "Grease the axle with axle grease.", "Pour water on it.", "Drive faster so you can't hear it.", "A squeaking wheel is asking for grease. Without it, the axle wears out."],
      ["How do you saw a straight cut?", "Clamp a straight board along your line as a guide, and let the saw ride against it.", "Saw freehand as fast as you can.", "Break the board over your knee.", "A guide board keeps the saw on the line, so you don't need to see it."],
      ["A leather bridle strap has torn. How do you fix it?", "Punch new holes with an awl and stitch it with waxed thread, feeling each stitch.", "Tie a knot in it.", "Throw the bridle away.", "Leatherwork is all done by feel, which is why so many blind workers became fine harness makers."]
    ] },
  { id: "plant", name: "Planting", teacher: "Sally", badge: "Green Thumb", sound: "birds",
    intro: "Sally kneels in the warm spring soil and pats the ground beside her. Meadowlarks are singing. \"This garden feeds us all winter,\" she says. \"Plant it well, and it'll take care of you.\"",
    outro: "By the end of summer, the root cellar is full of potatoes, carrots and onions, and the pantry is lined with beans. Sally squeezes your hand. \"That's a winter's worth of suppers, grown by your own two hands.\"",
    lessons: [
      ["How do you keep the garden rows straight?", "Stretch a string between two stakes, and plant along the string.", "Throw the seeds anywhere.", "Plant everything in circles.", "A string line is a straight row you can follow with your fingers."],
      ["How do you tell bean seeds from corn seeds?", "By touch: beans are smooth and shaped like a kidney; corn kernels are flat with a little dent.", "By their color.", "You can't; they're the same.", "Every seed has its own shape. Your fingers learn them quickly."],
      ["How deep should you plant a seed?", "About two or three times as deep as the seed is wide; you can measure with a knuckle of your finger.", "As deep as you can dig.", "Just leave it on top of the ground.", "Small seeds go shallow and big seeds go deeper. Your finger is a handy ruler."],
      ["How do you remember which row is which?", "Put a stake at the end of each row with notches: one for carrots, two for beans, three for potatoes.", "Try to remember it all.", "Don't bother keeping track.", "Notched stakes are garden labels you can read with your hands."],
      ["How do you know if the garden needs water?", "Push a finger into the soil; if it's dry to the second knuckle, it's time to water.", "Water it every hour.", "Wait until the leaves fall off.", "The soil tells you, if you check it with your finger."],
      ["How do you tell weeds from your seedlings?", "Feel along your straight row: the plants in the row are yours, and anything between the rows is a weed.", "Pull out everything.", "Leave everything to grow.", "Straight rows make weeding by touch easy."],
      ["How do you know when the potatoes are ready?", "When the plants wilt and dry in late summer, dig gently with a fork and feel for firm potatoes.", "The day after you plant them.", "Wait until the ground freezes solid.", "Dried plants mean the potatoes underground are done growing."],
      ["How do you keep vegetables all winter?", "Store them in the cool, dark root cellar, with apples and potatoes in separate bins.", "Leave them out in the sun.", "Keep them in the house by the stove.", "A cool, dark cellar keeps vegetables for months. Apples kept beside potatoes make them sprout."]
    ] },
  { id: "school", name: "Schooling", teacher: "Miss Hart, the school marm", badge: "Star Pupil", sound: "schoolbell",
    intro: "On Saturday mornings, Miss Eliza Hart drives her buggy out from the valley schoolhouse, where she is the school marm. \"When Sally and Samuel opened the Double S, I learned to read and write by touch so I could teach their students,\" she says, setting a book with raised letters in your hands. \"Reading, writing and sums. A rancher needs all three.\"",
    outro: "You read Miss Hart a whole chapter by touch, write a letter home with your slate and stylus, and do the ranch accounts without a single mistake. She closes the book with a happy snap. \"Top of my class,\" she says. \"I'll tell the whole valley.\"",
    lessons: [
      ["How do you read a book printed for blind readers?", "Run your fingertips lightly along the raised letters or dots, from left to right, line by line.", "Press hard and rub the page back and forth.", "Hold the book up to your ear.", "A light touch reads raised print best, and moving left to right, line by line, keeps your place."],
      ["How do you write a letter home?", "With a slate and stylus that press raised dots, or a writing frame that keeps your pencil on straight lines.", "Write anywhere on the page with no guide at all.", "Never write letters again.", "Blind writers in the 1880s used slates and styluses for raised dots, and writing frames for ink and pencil."],
      ["How do you do sums when you can't see the numbers?", "Use an arithmetic slate with pegs, or work it in your head and check it on your fingers.", "Guess the answer.", "Skip arithmetic; ranchers never need to count.", "Peg slates let blind students set out numbers by touch. Ranchers count cattle, money and hay every day."],
      ["How do you learn where Montana is in the country?", "Feel a raised map, where mountains are bumps and rivers are grooves.", "Look at a picture of the map.", "Ask a stranger passing by.", "Raised maps let you feel the shape of the land under your fingers."],
      ["Miss Hart spells a word aloud. How do you make sure you've learned it?", "Spell it back letter by letter, and feel the raised letters to check.", "Say the word louder.", "Change the subject.", "Hearing, saying and touching the letters all help a word stick."],
      ["Miss Hart asks, \"What does it mean that Montana is a territory?\"", "The United States governs it, but it isn't a state yet.", "Montana is its own country.", "Montana belongs to Canada.", "Montana was a territory from 1864 until it became a state in 1889."],
      ["Miss Hart reads a poem aloud. What's the best way to remember it?", "Listen closely, repeat it line by line, and say it again the next day.", "Hear it once and hope.", "Hum along instead of listening.", "Repeating line by line, and again the next day, plants a poem in your memory."],
      ["Why does Miss Hart say reading matters on a ranch?", "So you can read your own letters, contracts and the Good Book, and no one can cheat you.", "It doesn't matter at all.", "Only so you have something to do in winter.", "Reading for yourself means no one can fool you about a contract or a price."]
    ] },
  { id: "ranch", name: "Running the Ranch", teacher: "Sally and Samuel", badge: "Ranch Boss", sound: "cattle",
    intro: "At the kitchen table, Samuel spreads out a cash box, a ledger of raised-dot writing, and a letter from a cattle buyer. \"Cattle are only half of ranching,\" he says. \"The other half is business. Get this half wrong, and you lose the other.\"",
    outro: "You help sell the steers at a fair price, keep the books in raised dots, and plan the winter hay. Sally and Samuel exchange a smile. \"There's nothing left on this ranch you can't run,\" Samuel says.",
    lessons: [
      ["How do Sally and Samuel tell coins apart?", "By size, weight and edge: a dime has a ridged edge, a nickel is smooth and thicker, and a half dollar is large and ridged.", "By their color.", "By how they taste.", "Coins were made with different edges and sizes, so blind folks can count money by touch."],
      ["Paper money all feels the same. How do they keep track of bills?", "They fold each kind differently: ones flat, fives folded in half, tens folded twice.", "They trust the buyer to count it.", "They keep it all in one big pile.", "Folding each kind of bill its own way turns paper money into something you can read by touch."],
      ["How do they keep the ranch accounts?", "In a ledger of raised-dot writing, checked each week with a trusted helper who reads the bank book aloud.", "They never write anything down.", "They guess at the end of the year.", "Good records keep a ranch honest and alive, and raised-dot writing lets blind ranchers keep their own books."],
      ["A cattle buyer offers a very low price for your steers. What do you do?", "Know the price being paid at the railroad, say it plainly, and be ready to walk away.", "Take whatever he offers.", "Give the cattle to him for free.", "Knowing the market price is your best tool in any trade."],
      ["How do ranchers get their cattle to market in the 1880s?", "They drive them to the railroad, where cattle cars carry them east to the stockyards.", "They mail them.", "They walk them all the way to New York.", "The Northern Pacific Railroad crossed Montana in 1883, so ranchers could ship cattle east."],
      ["You need to hire a ranch hand. What matters most?", "Honesty, a willing heart, and kindness to people and animals, checked with people you trust.", "Whoever asks for the lowest pay.", "Whoever talks the loudest.", "Good help is honest and kind. Samuel always asks around before he hires."],
      ["Why register the Double S brand with the territory?", "A registered brand proves the cattle are yours if they wander off or are stolen.", "It looks nice on a cow.", "There's no reason at all.", "Montana ranchers registered their brands, so a brand on a steer was its owner's name."],
      ["Old-timers warn that a hard winter is coming. What does a wise rancher do?", "Put up plenty of hay in summer, and keep the herd small enough to feed through the winter.", "Buy more cattle in the fall.", "Hope the winter will be warm.", "The terrible winter of 1886 and 1887 killed huge numbers of cattle on the open range. Ranchers with hay and smaller herds came through it best."]
    ] },
  { id: "house", name: "Keeping House", teacher: "Sally", badge: "Keeper of the Hearth", sound: "page",
    intro: "Sally hands you a sewing basket and a washboard. \"A tidy house is a safe house,\" she says, \"especially when nobody in it can see. Let me show you how I keep mine.\"",
    outro: "The wash is clean, the buttons are on, the fire is banked and every item in the house is in its home. Sally sighs happily. \"I couldn't have done it better myself. Well, maybe a little.\"",
    lessons: [
      ["How do you thread a needle by touch?", "Cut the thread clean, moisten and flatten the end, hold the needle's eye against your fingertip, and guide the thread to it.", "Squint very hard.", "Use a piece of rope instead.", "A flattened thread end and a fingertip on the needle's eye let you thread by feel."],
      ["It's wash day. How do you know the clothes are clean?", "Feel for stiff spots and smell the cloth; scrub on the washboard until it feels soft and smells fresh.", "Look for stains.", "Never wash them at all.", "Dirt and stains feel stiff and smell stale. Your hands and nose know when cloth is clean."],
      ["Sally keeps an oil lamp for sighted visitors. How is it kept safe?", "It has one safe spot away from the curtains, and the wick is trimmed only when the lamp is cool.", "It's left burning all night by the curtains.", "It's carried around the house at a run.", "Blind folks don't need lamps, but guests do. Fire is the danger, so the lamp is kept carefully."],
      ["How do you draw water from the well?", "Lower the bucket by the rope, count the turns of the crank, and feel the weight change as it fills.", "Climb down into the well.", "Throw the bucket in and let go.", "Counting turns and feeling the weight tells you when the bucket is full."],
      ["How do you keep socks in pairs and colors sorted?", "Pin each pair together before washing, and sew a small knot inside to mark the color.", "Match them by guessing.", "Always wear mismatched socks.", "Pins and sewn marks turn colors into something you can feel."],
      ["How do you keep the fire alive overnight?", "Bank it: cover the hot coals with ashes so they glow slowly until morning.", "Pour water on it every night.", "Pile on wood and go to bed.", "Banked coals are easy to stir back to a fire in the morning, and much safer than a roaring blaze at night."],
      ["A button has fallen off Samuel's coat. What do you do?", "Find where the old threads were, and sew the button back with a few strong stitches, feeling for the holes.", "Glue it on.", "Throw out the coat.", "The old thread marks show exactly where the button belongs."],
      ["How do you keep the house so everyone can find things?", "Every item has a home, and you put it back the moment you're done.", "Let things land wherever they land.", "Move the furniture around every week.", "When everything has its place, everyone in the house can find anything, sighted or blind."]
    ] }
];
// After graduation: own a ranch, or take up work. All jobs that blind people did in the 1880s, or could well have done.
var RANCH_PLACES = [
  ["the Gallatin Valley in Montana, near the Double S", "Gallatin Valley"], ["the Powder River country of Wyoming", "Powder River"], ["the green foothills of Colorado", "Colorado foothills"]
];
var JOBS = [
  ["Piano tuner", "Schools for the blind teach piano tuning, because a fine ear is all you need. You travel from town to town by train, and every parlor piano in Montana Territory sings because of you."],
  ["Broom maker", "You open a broom shop in Bozeman, sorting broomcorn by touch and stitching each broom tight. Every ranch house in the valley sweeps with a broom you made."],
  ["Chair caner and basket weaver", "Your fingers weave cane seats and baskets so fine that folks order them from three counties away. Sally keeps her egg basket, the one you made, on the kitchen table."],
  ["Music teacher and fiddler", "You teach fiddle and singing to the children of the valley, and on Saturday nights you play for the dances. Nobody stays in their seat when you start a reel."],
  ["Teacher at a school for the blind", "You go back East to teach at a school for the blind, and you teach young people what Sally and Samuel taught you: that blindness is not the end of a good life."],
  ["Chuck wagon cook", "You sign on as cook for a big cattle outfit. The cowboys say your sourdough biscuits are worth riding a hundred miles for, and nobody dares to complain about the beans."],
  ["Horse trainer", "You open a training barn, gentling young horses with a soft voice and a steady hand. Ranchers bring you their wildest colts, and they leave with the calmest horses in the territory."],
  ["Harness and saddle maker", "You open a leather shop, cutting and stitching harness, bridles and saddles by touch. Cowboys say a saddle from your shop is the most comfortable seat in the West."],
  ["General store keeper", "You open a general store, with every can, sack and barrel kept in its own place and marked by touch. You know every customer by voice, and your prices are fair."],
  ["Newspaper writer", "You write stories and letters about life in the West with a writing frame and raised dots, and a helper copies them out for the newspaper. Readers back East can't get enough of them."]
];
// Ranks, by Know-How points (10 for each activity answered right the first time, 5 after a retry).
var RANKS = [[0, "Greenhorn"], [150, "Ranch Hand"], [375, "Top Hand"], [600, "Trail Boss"], [750, "Master Rancher"]];
var EXTRA_BADGES = [
  ["perfect", "Sharp as a Tack", "Answer every activity in a training area right the first time."],
  ["graduate", "Double S Graduate", "Learn everything and graduate from the Double S."],
  ["owner", "Rancher of Your Own", "Choose to own a ranch after graduation."],
  ["worker", "Honest Work", "Choose a trade after graduation."],
  ["master", "Master Rancher", "Reach the rank of Master Rancher."]
];

// ---- Life after graduation: courting, marriage and children ------------------------------------------
// People you may court: [name, age, who they are].
var SUITORS = {
  man: [
    ["Will Harper", 24, "the blacksmith in Bozeman, sighted, with a booming laugh and gentle hands"],
    ["Jonah Reyes", 22, "a vaquero who trains horses for the big outfits and plays the guitar by the campfire"],
    ["Henry Lark", 25, "who lost his sight in a mine and now tunes pianos; he knows every hymn by heart"]
  ],
  woman: [
    ["Ruth Calloway", 21, "the schoolteacher in Bozeman, sighted, who reads aloud so well the whole town comes to listen"],
    ["Lucy Bell", 23, "a rancher's daughter who can rope a calf faster than any of her brothers"],
    ["Martha Quinn", 22, "a basket weaver who has been blind since birth and studied at a school for the blind back East"]
  ]
};
// Courtship, marriage and raising your own children work like training: three choices, and a wrong
// answer is explained and comes around again. {spouse} and {child} are filled in for you.
var EVENTS = [
  { id: "court", name: "Courting {spouse}", teacher: "your heart", badge: "Hitched", sound: "fiddle",
    intro: "There's a church social in Bozeman on Saturday night, with pie, lemonade and a fiddler. Sally squeezes your arm. \"I hear {spouse} will be there.\" Samuel chuckles. \"Go on. Courting is a skill, too.\"",
    outro: "",
    lessons: [
      ["At the church social, how do you start talking with {spouse}?", "Introduce yourself, offer your hand, and ask about something {spouse} loves.", "Stand silently nearby until the social is over.", "Brag about how many cattle you can count.", "A friendly hello and a real question open the door. Listening well is the start of every good friendship."],
      ["You invite {spouse} on a picnic by the creek. What do you bring?", "A basket with your own sourdough biscuits, a jar of berry jam and a blanket.", "Nothing at all; {spouse} can bring the food.", "Your whole herd of cattle, to show off.", "Good food made by your own hands says you care, and the Double S taught you to cook it well."],
      ["You go to supper with {spouse}'s family for the first time. How do you act?", "Be polite, help clear the table, and listen to their stories.", "Talk only about yourself all evening.", "Arrive two hours late without a word.", "Families notice kindness and good manners. Helping with the dishes never hurts."],
      ["{spouse} asks how you manage everything without your sight. What do you say?", "Answer honestly and proudly, and offer to show how you do things.", "Change the subject quickly.", "Pretend you can still see.", "Being honest about your blindness, and proud of your skills, helps the people you love understand you."],
      ["You're ready to ask {spouse} to marry you. How do you do it?", "Ask Sally and Samuel for their blessing as your second family, then propose sincerely under the big cottonwood tree.", "Write it in a letter and never mention it again.", "Shout it across a crowded rodeo without warning.", "A sincere proposal, spoken from the heart in a quiet place, is the kind people remember all their lives."]
    ] },
  { id: "family", name: "Raising Your Family", teacher: "your own good sense", badge: "Proud Parent", sound: "laugh",
    intro: "Your home is full of little feet now. You remember everything Sally and Samuel taught you about children, and you're about to use every bit of it.",
    outro: "",
    lessons: [
      ["{child} has just learned to walk. How do you always know where {child} is?", "Sew a small brass bell onto {child}'s little boots, just like Little Sam wore at the Double S.", "Tie {child} to the table leg.", "Hope {child} stays put.", "The Double S bell trick works in every blind household. Children love the jingle."],
      ["{child} wants to learn to ride. What's the right first step?", "Start on gentle old Duke's grandson in the corral, with you holding the lead rope and talking the whole time.", "Put {child} on the wildest colt you own.", "Send {child} out alone on the open range.", "A gentle horse, a lead rope and a calm voice make a brave, safe rider."],
      ["It's time for {child} to start learning letters. How do you help?", "Teach letters with carved wooden blocks and raised dots, and read stories aloud every night.", "Wait until {child} is grown.", "Tell {child} that reading doesn't matter.", "You learned to read by touch, and you can teach your child the same way, side by side."],
      ["{child} asks to help on the ranch. Which job is just right for a young child?", "Feeding the chickens and gathering eggs with you.", "Fixing barbed wire alone.", "Driving cattle to the railroad.", "Small, safe chores teach children to be proud helpers, just as Little Sam was at the Double S."]
    ] },
  // A single mother: expecting a baby, and raising it on your own, with the Double S behind you.
  { id: "solo", name: "Expecting Your Baby", teacher: "Sally and Mrs. Pruitt the midwife", badge: "Brave Heart", sound: "birds",
    intro: "One spring morning you know for certain: a baby is on the way. You'll raise this little one on your own, and your heart is full of hope and a little worry. Sally takes both your hands in hers. \"Every mother learns as she goes. We'll learn it right alongside you.\"",
    outro: "",
    lessons: [
      ["You know a baby is coming. Who do you tell first?", "Sit down with Sally and Samuel, your second family, and tell them honestly.", "Keep it a secret from everyone until the baby comes.", "Leave Montana without a word to anyone.", "Sally hugs you tight. \"You won't do this alone. The Double S is your family.\" Good friends help carry the load."],
      ["How do you take care of yourself and the baby while you wait?", "Eat good food, rest when you're tired, and visit Mrs. Pruitt, the midwife in Bozeman.", "Keep breaking colts and lifting heavy sacks just as before.", "Skip meals to save money for the baby.", "Mrs. Pruitt has brought half the babies in the valley into the world. Good food, rest and her advice keep you and the baby strong."],
      ["Some folks in town whisper about a mother with no husband. What do you do?", "Hold your head high, stay kind, and let your good work and good heart speak for you.", "Shout at them in the middle of the street.", "Hide at home and never go to town again.", "In the 1880s some people judged mothers on their own harshly. Kindness and steady work win most folks over, and true friends stand by you."],
      ["How do you get your home ready for the baby?", "Sew soft little gowns and diapers by touch, and build a cradle with Samuel, sanding every edge smooth.", "Wait until the baby is born to think about it.", "Use an old crate with rough nails sticking out.", "Your hands can feel every rough spot. A smooth cradle and a stack of soft gowns are ready long before the baby."],
      ["How will you earn a living and care for the baby on your own?", "Carry the baby close in a sling during light chores, and trade work with neighbors who can mind the baby when you need help.", "Leave the baby alone in the house all day.", "Stop working and hope the money shows up.", "Frontier families traded help all the time. A sling keeps the baby close, and you can hear every coo and whimper."],
      ["The baby is coming tonight! What do you do?", "Send the neighbor's boy riding for Mrs. Pruitt, and ask Sally to sit with you.", "Saddle a horse and ride to town yourself.", "Tell no one and wait it out alone.", "A midwife and a friend at your side is exactly what every mother in the valley would want."]
    ] },
  // The Fourth of July cowboy contest in Bozeman. Choose one of three events each time you go.
  { id: "bronc", name: "Bronc Riding", teacher: "the old rodeo hand", badge: "Rodeo Rider", sound: "horse", rodeo: true,
    intro: "Your name is called for bronc riding. The crowd is roaring, and somewhere a bronc is snorting and kicking the chute boards. An old rodeo hand claps your shoulder. \"Ride by feel. That's all any of us do.\"",
    lessons: [
      ["Before the gate opens, what do you check?", "That the saddle cinch is tight, and that you hold the rein in one hand with a firm grip.", "Tie yourself to the saddle so you can't fall off.", "Nothing; just hope for the best.", "A tight cinch keeps the saddle on, and riders keep one hand on the rein and one free for balance."],
      ["The bronc explodes out of the chute! How do you ride?", "Sit deep, keep your heels down, and move with the rhythm of the bucks you feel through the saddle.", "Lean far forward and grab the mane with both hands.", "Stand straight up in the stirrups.", "Riding a bronc is all feel and balance, and that's something a blind rider can do as well as anyone."],
      ["You're thrown! What do you do?", "Tuck, roll away from the hooves, and listen for the pickup rider's voice.", "Hold onto the rein and get dragged.", "Lie still right under the horse.", "Rolling away fast keeps you clear of the hooves, and the pickup rider will guide you out."]
    ] },
  { id: "rope", name: "Team Roping", teacher: "your sighted partner", badge: "Rodeo Rider", sound: "cattle", rodeo: true,
    intro: "You enter the roping contest with a sighted partner, Ben, who rides beside you and calls out where the calf is. \"I'll be your eyes,\" Ben says, \"and you be the best roper in Montana.\"",
    lessons: [
      ["The calf bursts out. How do you get your rope ready?", "Build a good loop and swing it smoothly overhead while you listen to Ben call the calf's position.", "Throw the rope as soon as you can, loop or no loop.", "Keep the rope coiled until the calf stops.", "A smooth, steady swing is ready the moment your partner calls."],
      ["Ben shouts, \"Left, and close!\" What do you do?", "Neck-rein your horse to the left and throw on the next swing.", "Turn right, just in case.", "Stop your horse and wait.", "Trusting your partner's call, and your horse, is how a team catches the calf."],
      ["Your loop catches the calf! What now?", "Your horse holds the rope tight while you run down the rope, and tie three legs quickly and gently.", "Drop the rope and walk away.", "Shout until the calf gives up.", "A well-trained horse keeps the rope tight, and a quick, gentle tie wins the round."]
    ] },
  { id: "race", name: "The Horse Race", teacher: "your outrider", badge: "Rodeo Rider", sound: "horse", rodeo: true,
    intro: "The horse race is three times around the fairground track. Your friend Rosa rides alongside on her own horse to call out the turns. \"When I say go,\" she laughs, \"you go!\"",
    lessons: [
      ["How do you get ready at the starting line?", "Settle your horse with a calm voice, and listen for the starting pistol.", "Start early, before the pistol.", "Face the crowd instead of the track.", "A calm horse and sharp ears give you a clean start."],
      ["Rosa calls, \"Turn coming, easy left!\" What do you do?", "Shift your weight, rein gently left, and keep your horse balanced through the turn.", "Pull hard on both reins.", "Ignore her and gallop straight on.", "Smooth turns keep your horse on its feet and in the race."],
      ["It's the final stretch! How do you finish?", "Lean forward, stay low, and urge your horse on with your voice and your legs.", "Sit up tall and slow down to wave.", "Jump off and run the rest.", "Staying low and asking your horse for everything wins close races."]
    ] },
  // The summer gathering of the Double S's Crow neighbors.
  { id: "powwow", name: "The Summer Gathering", teacher: "Annie and Joseph", badge: "Honored Guest", sound: "drum",
    intro: "Annie and Joseph, Crow neighbors who have traded horses with Samuel for years, invite you to their family's summer gathering. In 1883 the government began banning many Native dances on the reservations, but families keep their songs and dances alive, often gathering around the Fourth of July. You hear the big drum before you reach the camp, deep and steady like a heartbeat, and many voices singing together. Annie takes your arm. \"You're our guest today. I'll show you how we do things.\"",
    outro: "As the evening cools, the drum and the singing go on under the stars. Joseph says, \"You were a good guest. You listened.\" Annie presses a small beaded pouch into your hand, the beads smooth and cool under your fingers. \"So you remember us.\" You will.",
    lessons: [
      ["You arrive at the gathering. What do you do first?", "Greet Annie and Joseph, thank them for inviting you, and follow their lead.", "Walk straight into the middle of the dance circle.", "Start picking up things that seem interesting.", "A guest's first job is to greet the hosts with thanks, then listen and follow."],
      ["The drum begins, and the singers start a song. How do you show respect?", "Listen quietly, and stand when your hosts stand.", "Talk loudly over the singing.", "Walk over and tap on the drum yourself.", "The drum and its songs are honored. A good guest listens and follows the hosts."],
      ["A dancer's regalia brushes your arm, and you're curious about the beadwork. What do you do?", "Ask before touching anything, and only touch if you are invited.", "Grab the beadwork to feel it.", "Tug on a feather to see if it's real.", "Regalia is precious and often made by family members over many months. Always ask first."],
      ["An elder offers you food at the feast. How do you respond?", "Accept it gratefully and say thank you.", "Refuse it without a word.", "Ask for something different.", "Sharing food is a gift. Accepting it with thanks honors the person who gave it."],
      ["Everyone is invited to join a dance. What do you do?", "Join in if you're invited, moving with the beat of the drum and going the same way as everyone else around the circle.", "Run across the circle against everyone else.", "Dance in the middle so everyone notices you.", "When everyone is invited, joining in with care, and following the other dancers, is welcome."]
    ] }
];
var RODEO_PRIZES = [["first place", 50], ["second place", 25], ["third place", 10], ["a fine try", 0]];
var LIFE_BADGES = [
  ["parentsmany", "Full House", "Raise three children."],
  ["rodeochamp", "Rodeo Champion", "Win first place at the rodeo."]
];
