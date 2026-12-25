// SPDX-License-Identifier: AGPL-3.0-or-later
// Western Ways With Sona: the endless story. After graduation, every season of every year brings a
// new happening. A happening is { id, seasons: [0 spring, 1 summer, 2 fall, 3 winter], ranch: only
// for ranch owners, text, choices }. A choice is [label, what happens, money, cattle, happiness, flag].
// Every happening has three choices. All written for this game.
// Copyright (C) 2026 Carol and Josh (jhdrummer3).
"use strict";
var SEASONS = ["spring", "summer", "fall", "winter"];
var LIFE_EVENTS = [
  { id: "latesnow", seasons: [0], text: "A late snowstorm blows in just as your garden seedlings come up.", choices: [
    ["Cover the rows with old blankets and straw", "You feel your way down the string lines and tuck every row in. The seedlings come through the snow just fine.", 0, 0, 5],
    ["Plan to replant after the storm", "Most of the seedlings freeze, but you replant, and the garden catches up by summer.", -5, 0, 0],
    ["Leave the garden to take its chances", "The frost takes nearly everything, and you buy vegetables in town all year.", -10, 0, -5]] },
  { id: "schoolvisit", seasons: [0, 2], text: "Miss Hart, the school marm, asks if you'll visit the schoolhouse and show the children how you read by touch.", choices: [
    ["Visit gladly, with a raised-letter book", "The children crowd around to feel the letters, and one little girl asks if she can learn too. Miss Hart beams.", 0, 0, 10],
    ["Send a long letter for her to read aloud", "Miss Hart reads your letter to the class, and every child writes back to you.", 0, 0, 4],
    ["Say you're too busy this year", "Miss Hart understands, but you wonder what the children would have asked.", 0, 0, -3]] },
  { id: "peddler", seasons: [0, 1, 2], text: "A peddler's wagon rattles into the yard, jingling with pots, ribbons, needles and a fiddle for sale.", choices: [
    ["Buy needles, thread and a ribbon", "Small things, but your sewing basket is full again, and the ribbon makes a fine gift.", -3, 0, 3],
    ["Buy the fiddle", "It costs a fair bit, but music fills your house every evening now.", -15, 0, 12],
    ["Thank him and send him on his way", "He tips his hat and rattles off toward the next ranch.", 0, 0, 0]] },
  { id: "tobycolt", seasons: [0, 2], text: "Toby Wells, the horse trainer, rides up leading a young colt. \"Nobody else can do anything with this one,\" he says. \"I'll pay you to start him.\"", choices: [
    ["Take the colt and train him with patience", "Within a month the colt is gentle as a lamb. Toby pays you, and sends two more ranchers your way.", 25, 0, 5],
    ["Thank Toby, but say no this time", "Toby nods. \"Another time, then.\"", 0, 0, 0],
    ["Take the colt and try to train him fast", "The colt won't trust you when you rush him, and Toby takes him back. You remember: patience.", 0, 0, -5]] },
  { id: "mud", seasons: [0], text: "Spring mud has turned the road to town into a river of muck, and you're nearly out of flour.", choices: [
    ["Wait two days for the road to dry", "You make do with cornmeal, and the road is firm by Thursday.", 0, 0, 0],
    ["Hitch two horses to the wagon and go slowly", "The horses pull you through, and you come home muddy, proud and loaded with flour.", 0, 0, 3],
    ["Walk to town through the mud", "You make it, but you're worn out, and your boots will never be the same.", -2, 0, -4]] },
  { id: "letter", seasons: [0, 1, 2, 3], text: "A letter comes from a young man named Caleb, who lost his sight last winter. He has heard about you and asks for advice.", choices: [
    ["Write back with everything Sally and Samuel taught you", "Caleb writes again a month later: he walked to his barn alone using a guide rope, just as you told him.", 0, 0, 10],
    ["Invite him to come and visit", "Caleb stays a week and leaves with a walking stick you made him and a new spark of hope.", -5, 0, 12],
    ["Tell him to write to Sally and Samuel instead", "Sally writes to say Caleb has arrived at the Double S. It's a start.", 0, 0, 3]] },
  { id: "calving", seasons: [0], ranch: true, text: "It's calving season, and late one night a heifer is having trouble.", choices: [
    ["Go out with a partner and help her gently, by feel", "Your hands find the calf's legs, and with a steady pull a healthy calf slides into the straw. Mother and baby are fine.", 0, 1, 5],
    ["Wait until morning", "By morning it's too late for the calf. You'll go out sooner next time.", 0, -1, -5],
    ["Ride for the neighbor who has helped many heifers", "The neighbor comes, and together you save the calf. You owe him a favor and a pie.", -5, 1, 2]] },
  { id: "highcreek", seasons: [0], ranch: true, text: "The creek is roaring with snowmelt, and part of the herd is stranded on the far side.", choices: [
    ["Wait for the water to drop", "In three days the creek settles, and the cattle wander home on their own.", 0, 0, 0],
    ["Drive them across at the shallow ford you know by sound", "You find the ford by its gentle riffle, and every cow comes across safe.", 0, 0, 4],
    ["Push them through the fast water now", "Two cows are swept downstream. It was a hard lesson.", 0, -2, -5]] },
  { id: "haying", seasons: [1], text: "It's haying time. The meadow grass is tall and sweet, and every rancher says the same thing: put up hay in summer, or pay for it in winter.", choices: [
    ["Put up plenty of hay, with hired help", "Your haystacks stand tall and fragrant by August. Whatever winter brings, your animals will eat.", -10, 0, 3, "hay"],
    ["Put up a little hay on your own", "You cut what you can by hand. It might be enough for an easy winter.", -2, 0, 0],
    ["Skip the haying this year", "You save the work for now, and hope for a gentle winter.", 0, 0, 0]] },
  { id: "wildwest", seasons: [1], text: "A traveling Wild West show comes to Bozeman, with trick riders, roping and a brass band.", choices: [
    ["Go with the whole family", "The children shriek with joy at the trick riders, and you can feel the hoofbeats through the bleachers.", -5, 0, 12],
    ["Stay home and work", "The ranch gets a good day's work, and the family hears all about it from the neighbors.", 0, 0, -2],
    ["Show the crowd a riding trick of your own", "The crowd goes wild for the blind rider from the valley, and the showman pays you to ride again tomorrow.", 10, 0, 8]] },
  { id: "namingfeast", seasons: [1], text: "Annie and Joseph send word that their granddaughter has a new baby, and they invite you to the naming feast.", choices: [
    ["Go, bringing a quilt you sewed as a gift", "Annie holds the quilt close and thanks you, and you sit with the family as the baby is welcomed.", -5, 0, 10],
    ["Go and help with the cooking", "You stir pots with Annie's sisters all afternoon, laughing, and eat the best meal of the summer.", 0, 0, 10],
    ["Send your regrets and a kind letter", "Joseph writes back that your letter was read aloud, and you were missed.", 0, 0, -2]] },
  { id: "dryspell", seasons: [1], text: "A dry spell has the garden thirsty and the well running low.", choices: [
    ["Carry water at dawn and dusk, testing the soil with your finger", "It's hard work, but the garden makes it through the dry spell.", 0, 0, 3],
    ["Let the garden go this year", "The vegetables wither, and the root cellar will be thin this winter.", -5, 0, -5],
    ["Hire help to dig the well deeper", "It costs money, but the new well is cold, sweet and deep.", -20, 0, 5]] },
  { id: "thunder", seasons: [1], text: "A thunderstorm rolls over the valley, and the horses in the corral are terrified by the lightning.", choices: [
    ["Follow the guide rope out and lead them into the barn, talking softly", "One by one the horses follow your calm voice into the barn, safe and dry.", 0, 0, 5],
    ["Leave them out in the corral", "The horses break a rail in their fright. You'll be mending fence tomorrow.", -3, 0, -3],
    ["Run out shouting and waving your arms", "Your shouting only frightens them more. When the storm passes, you bring them in quietly.", -2, 0, -5]] },
  { id: "spellingbee", seasons: [1, 2], text: "A letter from Sally and Samuel: Little Sam won the spelling bee at Miss Hart's school!", choices: [
    ["Write back with your congratulations", "Little Sam writes back himself, in raised dots, to say thank you.", 0, 0, 5],
    ["Ride over with a berry pie", "Little Sam eats half the pie by himself, and Sally says you spoil him.", -2, 0, 10],
    ["Tell everyone at church on Sunday", "Half the valley sends Little Sam their good wishes.", 0, 0, 5]] },
  { id: "straybull", seasons: [1, 2], ranch: true, text: "A neighbor's bull has broken through your fence and is in with your cows.", choices: [
    ["Fix the fence, and lead the bull home politely", "Your neighbor is grateful, and sends his boys to help you with branding.", 0, 0, 5],
    ["Keep the bull and ask for payment", "You get a little money, but your neighbor is cool to you for months.", 10, 0, -5],
    ["Chase him off and fix the fence", "The bull trots home, and you mend the fence by feel.", 0, 0, 0]] },
  { id: "thieves", seasons: [1, 2], ranch: true, text: "Word spreads that horse thieves have been seen in the valley.", choices: [
    ["Lock the horses in the barn at night, with your dog on watch", "The thieves pass you by. A locked barn and a good dog are hard to beat.", 0, 0, 3],
    ["Sit up every night by the corral", "You lose a lot of sleep, but nothing is taken.", 0, 0, -3],
    ["Do nothing and hope", "One morning a good saddle horse is gone. You'll lock the barn from now on.", -30, 0, -5]] },
  { id: "harvest", seasons: [2], text: "Harvest time: the potatoes, carrots and onions are ready.", choices: [
    ["Dig them and store them in the root cellar", "Bins of potatoes and carrots fill the cellar, and the winter looks a lot less hungry.", 0, 0, 5],
    ["Sell half in town", "Fresh vegetables sell well in Bozeman, and your purse is heavier.", 15, 0, 0],
    ["Leave them in the ground a while longer", "An early freeze gets half of them. You'll dig sooner next year.", -5, 0, -3]] },
  { id: "schoolstove", seasons: [2], text: "Miss Hart's schoolhouse needs a new stove before winter, and the valley is raising money.", choices: [
    ["Give ten dollars", "The new stove arrives by rail, and Miss Hart says the children will think of you every cold morning.", -10, 0, 10],
    ["Help install the stove yourself", "You fit the stovepipe by feel, and the schoolhouse is snug and warm.", 0, 0, 8],
    ["Keep your money this year", "The valley manages without you, but you feel a little left out.", 0, 0, -3]] },
  { id: "barndance", seasons: [2], text: "There's a barn dance at the Double S, and the whole valley is invited.", choices: [
    ["Go and dance every reel", "You dance until your feet ache, and Samuel says you've got the best steps in Montana.", 0, 0, 12],
    ["Play the fiddle for the dancers", "The barn floor shakes with dancing, and everyone asks who taught you to play.", 0, 0, 10],
    ["Stay home and rest", "A quiet evening by the stove is nice too.", 0, 0, 0]] },
  { id: "mare", seasons: [2], text: "Toby Wells is selling a fine, gentle mare he trained himself.", choices: [
    ["Buy her", "She's the steadiest horse you've ever ridden, and the children adore her.", -40, 0, 8],
    ["Trade Toby a colt you trained for her", "Toby shakes on it. \"Fair trade. That colt of yours is a good one.\"", 0, 0, 6],
    ["Thank him, but say no", "Toby nods. \"She'll be here if you change your mind.\"", 0, 0, 0]] },
  { id: "chinking", seasons: [2], text: "The first frost is here. The cabin walls need fresh chinking, and the stovepipe needs cleaning.", choices: [
    ["Do both, feeling for every gap", "Your house is snug and the stove draws well. Winter can come.", -2, 0, 5],
    ["Do just the stovepipe", "The stove is safe, but the wind whistles through the walls all winter.", 0, 0, -2],
    ["Put it off until spring", "A drafty, smoky winter makes everyone cross.", 0, 0, -6]] },
  { id: "preacher", seasons: [0, 1, 2], text: "A circuit preacher rides through and holds a meeting under the big cottonwoods.", choices: [
    ["Go to the meeting with your family", "The hymns rise up through the cottonwoods, and you sing every verse by heart.", 0, 0, 8],
    ["Invite the preacher to supper", "He tells stories of every town from here to Texas, and blesses your table.", -3, 0, 10],
    ["Stay home this time", "You hear the singing faintly on the wind.", 0, 0, 0]] },
  { id: "roundup", seasons: [2], ranch: true, text: "It's fall roundup! The cattle buyers are waiting at the railroad.", choices: [
    ["Ship ten steers to market", "You count them through the gate with pebbles, ten exactly, and the buyer pays a fair price.", 250, -10, 3],
    ["Ship just five, and keep the herd growing", "A smaller check, but a bigger herd next year.", 120, -5, 2],
    ["Keep them all this year", "The herd grows, but you'll be short of money this winter.", 0, 0, -2]] },
  { id: "buyer", seasons: [2], ranch: true, text: "A cattle buyer rides out to the ranch and offers a fair price for eight steers.", choices: [
    ["Sell him the eight steers", "You shake on it, and the money goes into the cash box, folded by kind.", 200, -8, 2],
    ["Ask for a little more, and be ready to walk away", "He grumbles, then pays it. Knowing the price at the railroad pays off.", 230, -8, 0],
    ["Don't sell this time", "He rides off, and you keep your steers.", 0, 0, 0]] },
  { id: "blizzard", seasons: [3], text: "A blizzard howls for three days, and the snow is piled to the windowsills.", choices: [
    ["Follow the guide rope to the barn for every chore", "Hand over hand along the rope, you feed and water every animal, three times a day.", 0, 0, 5],
    ["Stay inside and skip the chores", "The animals go hungry and thirsty for three days. You won't do that again.", -5, 0, -8],
    ["Go out without the rope", "You're turned around in the white roar, and you find your way back only by luck and a fence line. Never again.", 0, 0, -10]] },
  { id: "christmas", seasons: [3], text: "It's Christmas! The family gathers around the stove.", choices: [
    ["Carve wooden gifts for everyone", "Every gift is smooth and handmade, and everyone can tell which is theirs by touch.", 0, 0, 12],
    ["Buy presents from the store in town", "The children's eyes go wide at the store-bought presents.", -15, 0, 10],
    ["Sing carols and read the Christmas story from your raised-dot Bible", "Your fingers find the old, familiar words, and everyone sings until the fire burns low.", 0, 0, 12]] },
  { id: "cough", seasons: [3], text: "Someone in the family has a bad cough that won't go away.", choices: [
    ["Keep them warm, give broth and rest, and call the doctor if it gets worse", "With rest and care, the cough is gone in a week.", -5, 0, 5],
    ["Hope it goes away on its own", "The cough lingers for a month, and everyone is worn out.", 0, 0, -10],
    ["Send for the doctor right away", "The doctor brings good medicine, and the cough clears up fast.", -10, 0, 5]] },
  { id: "trough", seasons: [3], text: "The water trough freezes solid every single morning.", choices: [
    ["Break the ice with an axe every morning", "It's cold work, but the animals always have water.", 0, 0, 3],
    ["Haul warm water out from the house", "It's slow, but the animals drink deeply.", -2, 0, 2],
    ["Let them eat snow", "The animals grow thin and thirsty. You'll break the ice from now on.", -5, 0, -8]] },
  { id: "evenings", seasons: [3], text: "The winter evenings are long and dark, but your house is warm.", choices: [
    ["Read aloud and teach the children their letters by touch", "Night after night, the children learn their letters at the kitchen table, giggling.", 0, 0, 10],
    ["Mend harness and bridles to sell in spring", "Your stitches are fine and strong, and the harness sells well when the snow melts.", 15, 0, 0],
    ["Go to bed early and rest", "Long nights of sleep leave everyone rested and cheerful.", 0, 0, 3]] },
  { id: "traveler", seasons: [3], text: "A traveler stuck in the snow knocks on your door at night.", choices: [
    ["Take them in and give them supper and a warm bed", "The traveler turns out to be a newspaper writer, who writes a kind story about your home.", -3, 0, 10],
    ["Give directions to the next ranch and a lantern", "The traveler thanks you and trudges on toward the neighbor's light.", -1, 0, 3],
    ["Keep the door shut", "In the morning, you worry about the traveler all day.", 0, 0, -8]] },
  { id: "deepsnow", seasons: [3], ranch: true, text: "The snow is so deep that the cattle can't reach the grass.", choices: [
    ["Feed them from your haystack", "", 0, 0, 0, "feedhay"],
    ["Buy hay from a neighbor", "It costs a good deal, but your cattle eat.", -40, 0, 0],
    ["Let them get by on their own", "Six head are lost to hunger. It's a hard winter's lesson.", 0, -6, -5]] },
  { id: "wolves", seasons: [3], ranch: true, text: "Wolves howl near the herd on a cold night.", choices: [
    ["Bring the herd in close to the barn, with the dogs", "The wolves keep their distance from the barking dogs and the barn.", 0, 0, 3],
    ["Sit up all night with your partner by the corral", "You lose a night's sleep, but the herd is safe.", 0, 0, -2],
    ["Hope they move on", "In the morning one calf is missing.", 0, -1, -3]] }
];
// Happenings that come only once: the Hard Winter, statehood, and your oldest child starting school.
var HARD_WINTER = { id: "hardwinter", text: "The winter of 1886 is the worst anyone in Montana has ever known. Blizzard follows blizzard, the snow crusts with ice, and in January the cold drops to forty below.", choices: [
  ["Feed every animal from your haystack", "", 0, 0, 0, "hardhay"],
  ["Keep the animals close to the barn and wait it out", "", 0, 0, 0, "hardwait"],
  ["Share some of your hay with a struggling neighbor", "", 0, 0, 0, "hardshare"]] };
var STATEHOOD = { id: "statehood", text: "News comes over the telegraph wire and spreads across the valley: on November 8, 1889, Montana has become the 41st state!", choices: [
  ["Celebrate in Bozeman with the whole valley", "There's a parade, a brass band and fireworks you can hear echoing off the mountains.", -5, 0, 10],
  ["Ring the ranch bell until your arms ache", "The bell rings out over the valley, and neighbors ring theirs back.", 0, 0, 8],
  ["Write to Sally and Samuel about the news", "Samuel writes back: \"Montana's a state, and you're a Montanan. We're proud of you.\"", 0, 0, 6]] };
var FIRST_SCHOOL = { id: "firstschool", text: "{child} is six years old and ready for Miss Hart's school!", choices: [
  ["Walk {child} to school on the first day", "Miss Hart greets you at the door. \"I've been waiting for this one,\" she says, and {child} runs inside without looking back.", 0, 0, 10],
  ["Teach {child} at home first, by touch, then send them", "{child} starts school already reading, and Miss Hart says you're a fine teacher.", 0, 0, 6],
  ["Send {child} along with the neighbor children", "{child} comes home full of stories about the schoolhouse and the new stove.", 0, 0, 4]] };
