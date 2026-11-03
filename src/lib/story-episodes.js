// Bible story references use the public-domain World English Bible (eBible.org/engwebp/).
// A chapter reflection and an explicitly named game action earn each story medal.
const episodes = `
A Sky Full of Promise|Genesis|9|rainbow|daily:7
Dust and Breath|Genesis|2|sprout|daily:1
East of Eden|Genesis|3|gate|boss:1
A Keeper of Others|Genesis|4|heart|friends:1
Walk with God|Genesis|5|feet|days:7
Room in the Ark|Genesis|6|ark|gear:3
Two by Two|Genesis|7|ark|friends:2
The Dove Returns|Genesis|8|dove|weekly:1
Count the Stars|Genesis|15|star|days:15
A Well in the Wilderness|Genesis|16|well|boss:1
Laughter in the Tent|Genesis|18|house|daily:3
A Guest at the Table|Genesis|18|loaves|friends:1
A New Name|Genesis|17|scroll|skills:1
The Mountain Provides|Genesis|22|mountain|boss:3
Water for the Camels|Genesis|24|well|daily:10
A Ladder to Heaven|Genesis|28|ladder|weekly:4
Wrestling Until Dawn|Genesis|32|flame|boss:5
A Coat of Many Colours|Genesis|37|cloak|gear:4
Dreams in the Dark|Genesis|40|star|days:10
Seven Years of Plenty|Genesis|41|grain|weekly:7
A Silver Cup|Genesis|44|cup|long:1
You Meant It for Good|Genesis|50|heart|boss:7
A Basket on the River|Exodus|2|basket|daily:2
The Burning Bush|Exodus|3|flame|skills:2
Let My People Go|Exodus|5|chain|boss:2
A Door Marked for Hope|Exodus|12|door|weekly:2
A Pillar in the Night|Exodus|13|flame|days:13
A Song on the Shore|Exodus|15|music|daily:15
Water from the Rock|Exodus|17|fountain|boss:4
Hands Held High|Exodus|17|hand|friends:2
Words on the Mountain|Exodus|20|scroll|skills:3
A Place to Meet|Exodus|25|house|gear:2
The Golden Detour|Exodus|32|road|long:2
A Face That Shone|Exodus|34|sun|days:34
Skilled Hands|Exodus|35|hand|skills:5
The Cloud Moves|Exodus|40|cloud|weekly:5
A Fire Kept Burning|Leviticus|6|flame|days:6
Love Your Neighbour|Leviticus|19|heart|friends:1
The Jubilee Trumpet|Leviticus|25|trumpet|daily:50
A Blessing to Carry|Numbers|6|sun|gear:1
Grapes from the Promise|Numbers|13|fruit|long:3
A Different Spirit|Numbers|14|shield|boss:6
A Staff That Blossomed|Numbers|17|sprout|skills:4
A Voice on the Road|Numbers|22|road|daily:22
Words on Your Doorposts|Deuteronomy|6|door|days:6
Choose Life|Deuteronomy|30|tree|long:1
Across the Jordan|Joshua|3|waves|weekly:3
Twelve Stones to Remember|Joshua|4|stone|daily:12
When the Walls Fell|Joshua|6|trumpet|boss:7
As for Me and My House|Joshua|24|house|friends:3
Under the Palm Tree|Judges|4|tree|skills:4
Three Hundred Lights|Judges|7|lamp|daily:300
Strength to Begin Again|Judges|16|chain|boss:8
Where You Go|Ruth|1|road|friends:1
Gleaning in the Fields|Ruth|2|grain|daily:20
A Redeemer at the Gate|Ruth|4|gate|weekly:4
A Prayer at Shiloh|1 Samuel|1|hand|days:3
Speak, I Am Listening|1 Samuel|3|ear|days:5
A Shepherd Chosen|1 Samuel|16|sheep|skills:2
Five Smooth Stones|1 Samuel|17|stone|boss:5
A Friendship Like Jonathan|1 Samuel|18|heart|friends:2
Mercy in the Cave|1 Samuel|24|mountain|boss:4
A Dance of Joy|2 Samuel|6|music|daily:6
A Table for Mephibosheth|2 Samuel|9|loaves|friends:3
A Wise Request|1 Kings|3|scroll|skills:6
A House of Prayer|1 Kings|8|house|days:8
Bread by the Brook|1 Kings|17|loaves|daily:17
A Jar That Never Emptied|1 Kings|17|jar|weekly:7
Fire on the Mountain|1 Kings|18|flame|boss:10
A Still Small Voice|1 Kings|19|ear|days:19
A Mantle Passed On|2 Kings|2|cloak|skills:8
Fill Every Jar|2 Kings|4|jar|gear:6
A Little Room Upstairs|2 Kings|4|house|weekly:4
Seven Dips in the River|2 Kings|5|waves|daily:7
An Axe That Floated|2 Kings|6|axe|boss:6
More with Us|2 Kings|6|shield|friends:3
A Book Rediscovered|2 Kings|22|book|days:22
A Song Before the Battle|2 Chronicles|20|music|boss:12
Rebuild the Altar|Ezra|3|stone|daily:30
The Good Hand|Ezra|7|hand|skills:7
A Wall in Fifty-Two Days|Nehemiah|6|wall|daily:52
Joy Is Your Strength|Nehemiah|8|sun|days:8
For Such a Time|Esther|4|crown|boss:4
A Banquet of Courage|Esther|5|cup|weekly:5
The Honour Reversed|Esther|6|crown|long:6
Though the Fig Tree|Habakkuk|3|tree|days:30
Yet I Will Trust|Job|13|anchor|boss:13
I Know My Redeemer|Job|19|sun|days:19
Out of the Whirlwind|Job|38|cloud|boss:15
Streams of Water|Psalms|1|tree|daily:10
The Work of Your Hands|Psalms|8|hand|skills:8
My Shepherd|Psalms|23|sheep|days:23
Be Still|Psalms|46|rest|days:14
A Clean Heart|Psalms|51|heart|daily:51
Under His Wings|Psalms|91|dove|gear:5
A Joyful Noise|Psalms|100|music|daily:100
Lift My Eyes|Psalms|121|mountain|long:12
Wonderfully Made|Psalms|139|star|skills:9
A Path Made Straight|Proverbs|3|road|weekly:3
An Iron Friendship|Proverbs|27|sword|friends:2
A Cord of Three|Ecclesiastes|4|chain|friends:3
Beautiful in Its Time|Ecclesiastes|3|seasons|long:3
Love Cannot Be Quenched|Song of Solomon|8|heart|days:8
Here I Am, Send Me|Isaiah|6|hand|weekly:6
Wings Like Eagles|Isaiah|40|dove|daily:40
A Way in the Wilderness|Isaiah|43|road|boss:9
Clay in the Potter’s Hands|Jeremiah|18|jar|skills:10
Mercies Every Morning|Lamentations|3|sun|days:30
Dry Bones, New Breath|Ezekiel|37|sprout|boss:11
A Heart of Flesh|Ezekiel|36|heart|long:6
The Fire Had No Power|Daniel|3|flame|boss:3
A Night with Lions|Daniel|6|shield|boss:6
The Writing on the Wall|Daniel|5|scroll|skills:5
Love That Returns|Hosea|3|heart|weekly:3
Restore the Years|Joel|2|grain|daily:200
Let Justice Roll|Amos|5|waves|weekly:5
A Shelter for Jonah|Jonah|4|tree|days:4
Walk Humbly|Micah|6|feet|daily:60
The Watchtower|Habakkuk|2|tower|long:2
Singing Over You|Zephaniah|3|music|days:3
Consider Your Ways|Haggai|1|road|weekly:1
Small Beginnings|Zechariah|4|seed|daily:4
Healing in His Wings|Malachi|4|dove|days:4
Follow the Star|Matthew|2|star|long:2
A Voice in the Wilderness|Matthew|3|ear|days:3
Bread Is Not Enough|Matthew|4|loaves|boss:4
Salt of the Earth|Matthew|5|jar|daily:5
A Hidden Treasure|Matthew|13|chest|gear:5
A Pearl of Great Price|Matthew|13|pearl|long:13
Take Courage, It Is I|Matthew|14|boat|boss:14
A Mountain Changed|Matthew|17|mountain|skills:10
Seventy Times Seven|Matthew|18|heart|daily:490
Workers in the Vineyard|Matthew|20|vine|daily:20
Ride into the City|Matthew|21|gate|weekly:21
Lamps at Midnight|Matthew|25|lamp|gear:5
Talents Put to Work|Matthew|25|coins|skills:15
A Garden of Prayer|Matthew|26|tree|days:26
Go into All the World|Matthew|28|road|friends:4
A Roof Opened|Mark|2|house|friends:4
Peace, Be Still|Mark|4|boat|boss:4
Who Touched My Cloak|Mark|5|cloak|gear:3
A Little Child in the Midst|Mark|9|heart|daily:9
The Widow’s Two Coins|Mark|12|coins|daily:2
A Table in an Upper Room|Mark|14|cup|friends:3
An Empty Tomb|Mark|16|sun|boss:16
A Song Before Sunrise|Luke|1|music|days:1
Room at the Manger|Luke|2|house|daily:2
Into Deep Water|Luke|5|net|weekly:5
A House on the Rock|Luke|6|house|long:6
Choose the Good Part|Luke|10|book|days:10
Teach Us to Pray|Luke|11|hand|days:11
Consider the Lilies|Luke|12|sprout|days:12
One Sheep Found|Luke|15|sheep|friends:1
One Coin Found|Luke|15|coins|gear:1
The Long Way Home|Luke|15|road|long:1
Up a Sycamore Tree|Luke|19|tree|skills:4
Water into Wine|John|2|jar|daily:6
Born from Above|John|3|cloud|days:3
A Well at Noon|John|4|well|daily:4
Pick Up Your Mat|John|5|road|boss:5
Bread of Life|John|6|loaves|days:6
Light of the World|John|8|lamp|gear:4
The Gate for the Sheep|John|10|gate|friends:2
Come Out, Lazarus|John|11|sun|boss:11
A Basin and a Towel|John|13|cup|daily:13
Many Rooms|John|14|house|gear:6
Abide in the Vine|John|15|vine|days:15
Breakfast on the Shore|John|21|fish|daily:21
A Net Full of Fish|John|21|net|daily:153
Tongues Like Fire|Acts|2|flame|skills:12
Silver and Gold Have I None|Acts|3|coins|daily:3
A Road through the Desert|Acts|8|road|days:8
The Damascus Turn|Acts|9|sun|boss:9
A Door for Everyone|Acts|10|door|friends:5
A Prayer, a Prison, a Door|Acts|12|key|boss:12
Midnight Songs|Acts|16|music|weekly:16
An Unknown Altar|Acts|17|stone|skills:17
A Window at Troas|Acts|20|window|days:20
Through the Shipwreck|Acts|27|boat|boss:27
Kindness on Malta|Acts|28|heart|friends:6
More Than Conquerors|Romans|8|shield|boss:20
A Living Offering|Romans|12|flame|daily:120
Run to Win|1 Corinthians|9|feet|weekly:9
Love Never Fails|1 Corinthians|13|heart|friends:7
Treasure in Clay Jars|2 Corinthians|4|jar|gear:6
New Creation|2 Corinthians|5|sprout|long:5
Carry One Another|Galatians|6|hand|friends:6
Rooted and Grounded|Ephesians|3|tree|skills:13
Press toward the Goal|Philippians|3|flag|long:10
Think on These Things|Philippians|4|star|days:40
Clothed in Kindness|Colossians|3|cloak|gear:6
Encourage One Another|1 Thessalonians|5|heart|friends:5
Quiet Work, Steady Hands|2 Thessalonians|3|hand|daily:90
An Example in Youth|1 Timothy|4|lamp|skills:14
Fan into Flame|2 Timothy|1|flame|skills:16
Fight the Good Fight|2 Timothy|4|sword|boss:40
Ready for Every Good Work|Titus|3|hand|weekly:30
Welcome Him as a Brother|Philemon|1|door|friends:8
An Anchor for the Soul|Hebrews|6|anchor|gear:6
A Cloud of Witnesses|Hebrews|12|cloud|days:120
Faith with Footsteps|James|2|feet|daily:250
Wisdom from Above|James|3|scroll|skills:20
Living Stones|1 Peter|2|stone|gear:6
Grow in Grace|2 Peter|3|sprout|days:180
Walk in the Light|1 John|1|lamp|daily:365
Love in Action|1 John|3|heart|weekly:52
Walking in Truth|2 John|1|road|days:90
A Welcome for Travellers|3 John|1|door|friends:10
Kept from Stumbling|Jude|1|shield|boss:25
A Door Open in Heaven|Revelation|4|door|long:20
A Multitude from Every Nation|Revelation|7|sun|friends:12
A River of Life|Revelation|22|fountain|days:365
All Things New|Revelation|21|sun|daily:1000
`
  .trim()
  .split("\n")
  .map((line) => {
    const [name, book, chapter, emblem, challenge] = line.split("|");
    return {
      key: `episode_${name
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/_$/g, "")}`,
      name,
      book,
      chapter: Number(chapter),
      emblem,
      challenge,
    };
  });
export const STORY_EPISODES = episodes;
const challengeText = (challenge) => {
  const [kind, value] = challenge.split(":"),
    count = Number(value);
  const label = {
    daily: `complete ${count} daily goals`,
    weekly: `complete ${count} weekly goals`,
    boss: `complete ${count} Boss Quests`,
    long: `complete ${count} long-term goals`,
    friends: `connect with ${count} ${count === 1 ? "friend" : "friends"}`,
    gear: `own ${count} equipment items`,
    skills: `learn ${count} skills`,
    days: `save reflections on ${count} different days`,
  }[kind];
  return count === 1
    ? label
        .replace(" goals", " goal")
        .replace(" Boss Quests", " Boss Quest")
        .replace(" skills", " skill")
        .replace("different days", "day")
    : label;
};
export const EPISODE_ACHIEVEMENTS = episodes.map((item, index) => {
  const count = Number(item.challenge.split(":")[1]);
  const tier =
    count >= 365 ? 6 : count >= 100 ? 5 : count >= 25 ? 4 : count >= 7 ? 3 : count >= 3 ? 2 : 1;
  return {
    id: `story_${item.key}`,
    name: item.name,
    category: "discovery",
    description: `Reflect on ${item.book} ${item.chapter} and ${challengeText(item.challenge)}.`,
    criteria: { type: "story", key: item.key, target: 2, order: 24 + index },
    tier,
    reference: `${item.book} ${item.chapter}`,
    emblem: item.emblem,
    icon: `/rpg/v2/achievements/story_${item.key}.svg`,
  };
});
export function episodeProgress({ has, completed, entries, character, friends }) {
  const counts = {
    daily: completed.filter((goal) => goal.timeframe === "daily").length,
    weekly: completed.filter((goal) => goal.timeframe === "weekly").length,
    boss: completed.filter((goal) => goal.timeframe === "boss_fight").length,
    long: completed.filter((goal) => goal.timeframe === "long_term").length,
    days: entries.length,
    friends,
    gear: new Set([...(character.unlocked_items || []), ...(character.equipped_items || [])]).size,
    skills: new Set(character.unlocked_skills || []).size,
  };
  return Object.fromEntries(
    episodes.map((item) => {
      const [kind, value] = item.challenge.split(":");
      return [
        item.key,
        Number(has(item.book, item.chapter)) + Number(counts[kind] >= Number(value)),
      ];
    }),
  );
}
