import fs from "node:fs";
import path from "node:path";

interface CuratedEntry {
  slug: string;
  wikiPage: string;
  tvmazeId?: number;
  mediaType: "MOVIE" | "SERIES";
  title: string;
  originalTitle?: string | null;
  releaseYear: number;
  genres: string[];
  countries: string[];
  rating: number;
  voteCount: number;
  popularityScore: number;
  synopsis: string;
  tropeTags: string;
}

const CURATED_CATALOG: CuratedEntry[] = [
  // --- Indian Blockbusters & Cult Classics (18) ---
  {
    slug: "kgf-chapter-1",
    wikiPage: "KGF:_Chapter_1",
    mediaType: "MOVIE",
    title: "KGF: Chapter 1",
    originalTitle: "ಕೆ.ಜಿ.ಎಫ್: ಚಾಪ್ಟರ್ 1",
    releaseYear: 2018,
    genres: ["Action", "Crime", "Drama", "Thriller"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 98000,
    popularityScore: 98.5,
    synopsis: "In the 1970s, a fierce gangster named Rocky rises from poverty in Mumbai and infiltrates the brutal gold mines of Kolar Gold Fields to assassinate a ruthless overlord, sparking an explosive rebellion for the enslaved workers.",
    tropeTags: "action explosive blockbuster underworld gangster rise to power gold mines revenge anti-hero masala dhamakedar"
  },
  {
    slug: "kgf-chapter-2",
    wikiPage: "KGF:_Chapter_2",
    mediaType: "MOVIE",
    title: "KGF: Chapter 2",
    originalTitle: "ಕೆ.ಜಿ.ಎಫ್: ಚಾಪ್ಟರ್ 2",
    releaseYear: 2022,
    genres: ["Action", "Crime", "Drama", "Thriller"],
    countries: ["India"],
    rating: 8.3,
    voteCount: 145000,
    popularityScore: 99.0,
    synopsis: "Having seized control of the Kolar Gold Fields, Rocky becomes a messiah to the oppressed and a feared kingpin, defending his empire against a ruthless antagonist Adheera and political forces closing in from Delhi.",
    tropeTags: "action explosive blockbuster sequel underworld empire gangster showdown high octane masala dhamakedar"
  },
  {
    slug: "rrr",
    wikiPage: "RRR",
    mediaType: "MOVIE",
    title: "RRR",
    originalTitle: "రౌద్రం రణం రుధిరం",
    releaseYear: 2022,
    genres: ["Action", "Adventure", "Drama", "History"],
    countries: ["India"],
    rating: 7.8,
    voteCount: 170000,
    popularityScore: 97.5,
    synopsis: "Set in 1920s British-ruled India, two legendary revolutionaries—fearless tribal protector Bheem and conflicted imperial officer Raju—forge an intense brotherhood before clashing in an explosive fight for freedom.",
    tropeTags: "action explosive historical epic brotherhood rebellion revolution bromance high octane masala dhamakedar"
  },
  {
    slug: "baahubali-the-beginning",
    wikiPage: "Baahubali:_The_Beginning",
    mediaType: "MOVIE",
    title: "Baahubali: The Beginning",
    originalTitle: "బాహుబలి: ది బిగినింగ్",
    releaseYear: 2015,
    genres: ["Action", "Adventure", "Drama", "Fantasy"],
    countries: ["India"],
    rating: 8.0,
    voteCount: 138000,
    popularityScore: 96.0,
    synopsis: "In ancient India, an adventurous young man raised in a village discovers his royal heritage as the rightful heir to the Mahishmati kingdom and vows to rescue his captive mother from a tyrannical ruler.",
    tropeTags: "epic action fantasy royal kingdom warfare lost heir revenge blockbuster waterfall"
  },
  {
    slug: "baahubali-2-the-conclusion",
    wikiPage: "Baahubali_2:_The_Conclusion",
    mediaType: "MOVIE",
    title: "Baahubali 2: The Conclusion",
    originalTitle: "బాహుబలి 2: ది కన్ క్లూజన్",
    releaseYear: 2017,
    genres: ["Action", "Adventure", "Drama", "Fantasy"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 112000,
    popularityScore: 97.0,
    synopsis: "When Mahendra Baahubali learns why Kattappa betrayed and killed his noble father Amarendra Baahubali, he rallies an army to overthrow the usurper Bhallaladeva and reclaim the throne of Mahishmati.",
    tropeTags: "epic action fantasy betrayal royal throne revenge sequel blockbuster cliffhanger resolved"
  },
  {
    slug: "vikram-2022",
    wikiPage: "Vikram_(2022_film)",
    mediaType: "MOVIE",
    title: "Vikram",
    originalTitle: "விக்ரம்",
    releaseYear: 2022,
    genres: ["Action", "Crime", "Thriller"],
    countries: ["India"],
    rating: 8.3,
    voteCount: 85000,
    popularityScore: 96.5,
    synopsis: "A black-ops investigator tracks a masked vigilante squad executing corrupt officials and uncovering a massive drug syndicate led by a terrifying cartel boss, leading to an explosive multi-front showdown.",
    tropeTags: "action thriller cartel undercover vigilante mystery twist revenge high octane dhamakedar"
  },
  {
    slug: "kantara",
    wikiPage: "Kantara_(film)",
    mediaType: "MOVIE",
    title: "Kantāra",
    originalTitle: "ಕಾಂತಾರ",
    releaseYear: 2022,
    genres: ["Action", "Adventure", "Drama", "Thriller"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 105000,
    popularityScore: 95.5,
    synopsis: "In a coastal Karnataka village, a fiery rebel clashes with a strict forest officer over ancestral forest land until greed, corruption, and ancient folklore spirits awaken a visceral supernatural reckoning.",
    tropeTags: "folklore supernatural village conflict action thriller mysticism spiritual climax"
  },
  {
    slug: "3-idiots",
    wikiPage: "3_Idiots",
    mediaType: "MOVIE",
    title: "3 Idiots",
    originalTitle: "3 इडियट्स",
    releaseYear: 2009,
    genres: ["Comedy", "Drama", "Romance"],
    countries: ["India"],
    rating: 8.4,
    voteCount: 440000,
    popularityScore: 98.0,
    synopsis: "Two engineering friends embark on a heartfelt road trip to find their long-lost college companion Rancho, reminiscing about his rebellious genius, unforgettable pranks, friendship, and pursuit of passion over pressure.",
    tropeTags: "college comedy friendship dosti inspirational feel-good emotional satire romance"
  },
  {
    slug: "tumbbad",
    wikiPage: "Tumbbad",
    mediaType: "MOVIE",
    title: "Tumbbad",
    originalTitle: "तुम्बाड",
    releaseYear: 2018,
    genres: ["Horror", "Fantasy", "Drama", "Mystery"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 64000,
    popularityScore: 94.0,
    synopsis: "Across generations in rain-soaked rural Maharashtra, a man becomes obsessed with an ancestral mansion hiding a cursed mythological treasure guarded by a terrifying fallen deity whose greed devours those who enter.",
    tropeTags: "folk horror atmospheric greed curse mythology dark fantasy suspense creepy"
  },
  {
    slug: "andhadhun",
    wikiPage: "Andhadhun",
    mediaType: "MOVIE",
    title: "Andhadhun",
    originalTitle: "अंधाधुन",
    releaseYear: 2018,
    genres: ["Thriller", "Crime", "Mystery", "Comedy"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 106000,
    popularityScore: 95.0,
    synopsis: "A pianist pretending to be blind to sharpen his craft becomes entangled in a web of unexpected plot twists after unwittingly witnessing the murder of a retired film star in his apartment.",
    tropeTags: "black comedy thriller unexpected twists suspense murder mystery deception clever plot"
  },
  {
    slug: "drishyam-2015",
    wikiPage: "Drishyam_(2015_film)",
    mediaType: "MOVIE",
    title: "Drishyam",
    originalTitle: "दृश्यम",
    releaseYear: 2015,
    genres: ["Crime", "Drama", "Mystery", "Thriller"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 97000,
    popularityScore: 94.5,
    synopsis: "When his family becomes involved in an accidental death involving the Inspector General's son, a street-smart cable operator constructs an airtight alibi inspired by cinema to outsmart a relentless police investigation.",
    tropeTags: "suspense thriller family protection cat and mouse investigation unexpected twist clever alibi"
  },
  {
    slug: "dangal",
    wikiPage: "Dangal_(2016_film)",
    mediaType: "MOVIE",
    title: "Dangal",
    originalTitle: "दंगल",
    releaseYear: 2016,
    genres: ["Drama", "Sport", "Action"],
    countries: ["India"],
    rating: 8.3,
    voteCount: 215000,
    popularityScore: 96.0,
    synopsis: "Based on a true story, former wrestler Mahavir Singh Phogat defies societal prejudice in rural Haryana to rigorously train his daughters Geeta and Babita into world-champion gold medalists.",
    tropeTags: "inspirational sports drama wrestling family empowerment father daughters true story"
  },
  {
    slug: "zindagi-na-milegi-dobara",
    wikiPage: "Zindagi_Na_Milegi_Dobara",
    mediaType: "MOVIE",
    title: "Zindagi Na Milegi Dobara",
    originalTitle: "ज़िन्दगी ना मिलेगी दोबारा",
    releaseYear: 2011,
    genres: ["Comedy", "Drama", "Adventure", "Romance"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 89000,
    popularityScore: 94.0,
    synopsis: "Three childhood friends reunite for an unforgettable bachelor road trip across Spain where each chooses an extreme sport, forcing them to confront old grudges, fears, and what it means to live freely.",
    tropeTags: "road trip friendship dosti feel-good adventure romance self-discovery comedy"
  },
  {
    slug: "dilwale-dulhania-le-jayenge",
    wikiPage: "Dilwale_Dulhania_Le_Jayenge",
    mediaType: "MOVIE",
    title: "Dilwale Dulhania Le Jayenge",
    originalTitle: "दिलवाले दुल्हनिया ले जायेंगे",
    releaseYear: 1995,
    genres: ["Romance", "Drama", "Comedy", "Musical"],
    countries: ["India"],
    rating: 8.0,
    voteCount: 78000,
    popularityScore: 95.0,
    synopsis: "Raj and Simran fall deeply in love during a European train trip, only for Simran's strict traditional father to arrange her marriage in Punjab—prompting Raj to win over her entire family with charm and iconic music.",
    tropeTags: "90s bollywood iconic romance musical love pyar family drama classic"
  },
  {
    slug: "gangs-of-wasseypur",
    wikiPage: "Gangs_of_Wasseypur",
    mediaType: "MOVIE",
    title: "Gangs of Wasseypur",
    originalTitle: "गैंग्स ऑफ़ वासेपुर",
    releaseYear: 2012,
    genres: ["Action", "Crime", "Drama", "Thriller"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 105000,
    popularityScore: 95.5,
    synopsis: "Spanning three generations of blood feuds in the coal-mining town of Wasseypur, Sardar Khan wages a gritty, explosive, and darkly comic war of vengeance against ruthless local politician Ramadhir Singh.",
    tropeTags: "gangster crime saga revenge feud action explosive cult classic mafia dhamakedar"
  },
  {
    slug: "sholay",
    wikiPage: "Sholay",
    mediaType: "MOVIE",
    title: "Sholay",
    originalTitle: "शोले",
    releaseYear: 1975,
    genres: ["Action", "Adventure", "Drama", "Comedy"],
    countries: ["India"],
    rating: 8.1,
    voteCount: 60000,
    popularityScore: 93.0,
    synopsis: "A retired police officer hires two witty outlaws, Jai and Veeru, to capture the merciless bandit Gabbar Singh terrorizing the village of Ramgarh in India's quintessential action-adventure masala classic.",
    tropeTags: "friendship dosti revenge action classic dacoit masala explosive iconic"
  },
  {
    slug: "hera-pheri",
    wikiPage: "Hera_Pheri_(2000_film)",
    mediaType: "MOVIE",
    title: "Hera Pheri",
    originalTitle: "हेरा फेरी",
    releaseYear: 2000,
    genres: ["Comedy", "Crime", "Drama"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 74000,
    popularityScore: 93.5,
    synopsis: "A quirky landlord Baburao and his two debt-ridden tenants Raju and Shyam stumble into a misdialed kidnapping ransom call and hatch a chaotic, hilarious scheme to get rich quick.",
    tropeTags: "cult comedy hilarious slapstick trio misunderstandings family funny"
  },
  {
    slug: "pushpa-the-rise",
    wikiPage: "Pushpa:_The_Rise",
    mediaType: "MOVIE",
    title: "Pushpa: The Rise",
    originalTitle: "పుష్ప: ది రైజ్",
    releaseYear: 2021,
    genres: ["Action", "Crime", "Drama", "Thriller"],
    countries: ["India"],
    rating: 7.6,
    voteCount: 84000,
    popularityScore: 94.0,
    synopsis: "A defiant daily-wage laborer rises relentlessly through the dangerous red sandalwood smuggling syndicate of Seshachalam forests, making bitter enemies of corrupt syndicates and a ruthless police officer.",
    tropeTags: "action explosive smuggling underworld rise to power swagger masala dhamakedar"
  },

  // --- Global High-Demand Movies & Series (10) ---
  {
    slug: "inception",
    wikiPage: "Inception",
    mediaType: "MOVIE",
    title: "Inception",
    originalTitle: null,
    releaseYear: 2010,
    genres: ["Science-Fiction", "Action", "Thriller", "Mystery"],
    countries: ["United States", "United Kingdom"],
    rating: 8.8,
    voteCount: 2600000,
    popularityScore: 99.5,
    synopsis: "A skilled thief who steals corporate secrets through shared dream-sharing technology is offered a chance to erase his criminal past by executing the impossible task of planting an idea—inception—deep inside a target's subconscious.",
    tropeTags: "mind-bending sci-fi heist dreams subconscious puzzle unexpected twist thriller"
  },
  {
    slug: "interstellar",
    wikiPage: "Interstellar_(film)",
    mediaType: "MOVIE",
    title: "Interstellar",
    originalTitle: null,
    releaseYear: 2014,
    genres: ["Science-Fiction", "Adventure", "Drama"],
    countries: ["United States", "United Kingdom"],
    rating: 8.7,
    voteCount: 2200000,
    popularityScore: 99.0,
    synopsis: "With Earth facing ecological collapse, former NASA pilot Cooper leaves his children behind to travel through a wormhole near Saturn across black holes and time dilation in search of a habitable new home for humanity.",
    tropeTags: "space exploration time dilation wormhole emotional father daughter mind-bending sci-fi"
  },
  {
    slug: "the-dark-knight",
    wikiPage: "The_Dark_Knight",
    mediaType: "MOVIE",
    title: "The Dark Knight",
    originalTitle: null,
    releaseYear: 2008,
    genres: ["Action", "Crime", "Drama", "Thriller"],
    countries: ["United States", "United Kingdom"],
    rating: 9.0,
    voteCount: 2950000,
    popularityScore: 99.8,
    synopsis: "When the sadistic criminal mastermind known as the Joker unleashes anarchy across Gotham City, Batman must confront moral chaos, betrayal, and the limits of justice alongside District Attorney Harvey Dent.",
    tropeTags: "superhero crime thriller vigilante chaos joker dark action masterpiece"
  },
  {
    slug: "parasite",
    wikiPage: "Parasite_(2019_film)",
    mediaType: "MOVIE",
    title: "Parasite",
    originalTitle: "기생충",
    releaseYear: 2019,
    genres: ["Thriller", "Drama", "Comedy", "Mystery"],
    countries: ["South Korea"],
    rating: 8.5,
    voteCount: 1010000,
    popularityScore: 97.5,
    synopsis: "Every member of the struggling Kim family cunningly infiltrates the luxurious household of the wealthy Park family as unrelated skilled tutors and staff—until a shocking basement secret triggers an explosive dark twist.",
    tropeTags: "social satire dark comedy thriller class divide infiltration unexpected twist"
  },
  {
    slug: "oldboy-2003",
    wikiPage: "Oldboy_(2003_film)",
    mediaType: "MOVIE",
    title: "Oldboy",
    originalTitle: "올드보이",
    releaseYear: 2003,
    genres: ["Thriller", "Mystery", "Action", "Drama"],
    countries: ["South Korea"],
    rating: 8.3,
    voteCount: 660000,
    popularityScore: 95.0,
    synopsis: "Inexplicably locked inside a private hotel-like cell for 15 years, Oh Dae-su is suddenly released with money and five days to uncover why he was imprisoned, leading to one of cinema's most devastating plot twists.",
    tropeTags: "revenge mystery neo-noir psychological thriller shocking unexpected twist dark"
  },
  {
    slug: "dark-series",
    wikiPage: "Dark_(TV_series)",
    tvmazeId: 17861,
    mediaType: "SERIES",
    title: "Dark",
    originalTitle: "Dark",
    releaseYear: 2017,
    genres: ["Science-Fiction", "Mystery", "Thriller", "Drama"],
    countries: ["Germany"],
    rating: 8.7,
    voteCount: 465000,
    popularityScore: 98.0,
    synopsis: "When children vanish in the quiet German town of Winden, four estranged families uncover a labyrinthine time-travel conspiracy spanning multiple 33-year cycles, hidden caves, and mind-bending paradoxes.",
    tropeTags: "time loop time travel cave mind-bending sci-fi thriller mystery paradox twists"
  },
  {
    slug: "attack-on-titan",
    wikiPage: "Attack_on_Titan_(TV_series)",
    tvmazeId: 919,
    mediaType: "SERIES",
    title: "Attack on Titan",
    originalTitle: "進撃の巨人",
    releaseYear: 2013,
    genres: ["Anime", "Action", "Drama", "Fantasy", "Mystery"],
    countries: ["Japan"],
    rating: 9.1,
    voteCount: 560000,
    popularityScore: 99.0,
    synopsis: "After colossal man-eating Titans breach the outer wall and destroy his hometown, Eren Yeager joins the Scout Regiment with Mikasa and Armin, uncovering dark political secrets and earth-shattering twists about humanity's survival.",
    tropeTags: "anime action dark fantasy survival titans war mystery twists"
  },
  {
    slug: "death-note",
    wikiPage: "Death_Note_(2006_TV_series)",
    tvmazeId: 1207,
    mediaType: "SERIES",
    title: "Death Note",
    originalTitle: "デスノート",
    releaseYear: 2006,
    genres: ["Anime", "Mystery", "Thriller", "Crime", "Supernatural"],
    countries: ["Japan"],
    rating: 8.9,
    voteCount: 410000,
    popularityScore: 98.0,
    synopsis: "A brilliant high school student discovers a supernatural notebook that kills anyone whose name is written inside, sparking a razor-sharp psychological cat-and-mouse thriller against enigmatic detective L.",
    tropeTags: "anime psychological thriller cat and mouse detective mind games supernatural crime"
  },
  {
    slug: "your-name",
    wikiPage: "Your_Name",
    mediaType: "MOVIE",
    title: "Your Name",
    originalTitle: "君の名は。",
    releaseYear: 2016,
    genres: ["Anime", "Romance", "Drama", "Fantasy"],
    countries: ["Japan"],
    rating: 8.4,
    voteCount: 340000,
    popularityScore: 96.5,
    synopsis: "A rural schoolgirl and a Tokyo boy mysteriously begin swapping bodies across time and space, building an emotional connection before racing against an impending comet disaster to find each other.",
    tropeTags: "anime romance body swap time slip emotional fantasy heartfelt twist"
  },
  {
    slug: "spirited-away",
    wikiPage: "Spirited_Away",
    mediaType: "MOVIE",
    title: "Spirited Away",
    originalTitle: "千と千尋の神隠し",
    releaseYear: 2001,
    genres: ["Anime", "Fantasy", "Adventure", "Family"],
    countries: ["Japan"],
    rating: 8.6,
    voteCount: 880000,
    popularityScore: 97.5,
    synopsis: "During her family's move to the suburbs, ten-year-old Chihiro wanders into a magical realm ruled by spirits and witches where her parents are turned into pigs, forcing her to work in a spirit bathhouse to save them.",
    tropeTags: "anime ghibli fantasy coming of age magical world family adventure"
  },

  // ============================================================================
  // BATCH 2: 90s/2000s Bollywood, South Indian Classics, K-Dramas, Anime & Global
  // ============================================================================

  // --- 90s & 2000s Bollywood Hits (11 new; DDLJ already included in Batch 1) ---
  {
    slug: "kuch-kuch-hota-hai",
    wikiPage: "Kuch_Kuch_Hota_Hai",
    mediaType: "MOVIE",
    title: "Kuch Kuch Hota Hai",
    originalTitle: "कुछ कुछ होता है",
    releaseYear: 1998,
    genres: ["Romance", "Drama", "Comedy", "Musical"],
    countries: ["India"],
    rating: 7.5,
    voteCount: 57000,
    popularityScore: 95.0,
    synopsis: "Years after losing his college best friend and wife, Rahul's young daughter follows her late mother's letters to reunite her father with his tomboyish college sweetheart Anjali in this iconic 90s Bollywood musical romance.",
    tropeTags: "90s bollywood romantic love triangle friendship second chance iconic music emotional classic"
  },
  {
    slug: "dil-to-pagal-hai",
    wikiPage: "Dil_To_Pagal_Hai",
    mediaType: "MOVIE",
    title: "Dil To Pagal Hai",
    originalTitle: "दिल तो पागल है",
    releaseYear: 1997,
    genres: ["Romance", "Musical", "Drama", "Comedy"],
    countries: ["India"],
    rating: 7.0,
    voteCount: 28000,
    popularityScore: 92.5,
    synopsis: "Set inside a vibrant musical dance troupe, passionate choreographer Rahul falls for graceful dancer Pooja while his longtime partner Nisha silently harbors unrequited love for him.",
    tropeTags: "90s bollywood romantic musical dance love triangle iconic songs classic"
  },
  {
    slug: "kabhi-khushi-kabhie-gham",
    wikiPage: "Kabhi_Khushi_Kabhie_Gham",
    mediaType: "MOVIE",
    title: "Kabhi Khushi Kabhie Gham...",
    originalTitle: "कभी ख़ुशी कभी ग़म",
    releaseYear: 2001,
    genres: ["Drama", "Romance", "Family", "Musical"],
    countries: ["India"],
    rating: 7.4,
    voteCount: 55000,
    popularityScore: 95.0,
    synopsis: "When the eldest son of a wealthy traditional Indian family marries for love against his proud father's wishes, years of estrangement follow until his younger brother sets out to London to reunite the broken family.",
    tropeTags: "bollywood family drama emotional romance musical estranged family reunion classic"
  },
  {
    slug: "kal-ho-naa-ho",
    wikiPage: "Kal_Ho_Naa_Ho",
    mediaType: "MOVIE",
    title: "Kal Ho Naa Ho",
    originalTitle: "कल हो ना हो",
    releaseYear: 2003,
    genres: ["Romance", "Drama", "Comedy", "Musical"],
    countries: ["India"],
    rating: 7.9,
    voteCount: 77000,
    popularityScore: 96.0,
    synopsis: "In New York City, terminally ill Aman transforms the troubled life of cynical Naina and helps her best friend Rohit win her heart while hiding his own deep love and heartbreaking secret.",
    tropeTags: "bollywood emotional romance bittersweet love sacrifice friendship iconic music tearjerker"
  },
  {
    slug: "munna-bhai-mbbs",
    wikiPage: "Munna_Bhai_M.B.B.S.",
    mediaType: "MOVIE",
    title: "Munna Bhai M.B.B.S.",
    originalTitle: "मुन्ना भाई एम.बी.बी.एस.",
    releaseYear: 2003,
    genres: ["Comedy", "Drama", "Romance"],
    countries: ["India"],
    rating: 8.1,
    voteCount: 91000,
    popularityScore: 95.5,
    synopsis: "A kind-hearted Mumbai underworld gangster enrolls in medical school to fulfill his father's dream and wins over patients and doctors alike with warmth, humor, and his famous 'jadoo ki jhappi' compassion.",
    tropeTags: "bollywood comedy feel-good gangster medical college heartwarming cult classic"
  },
  {
    slug: "rang-de-basanti",
    wikiPage: "Rang_De_Basanti",
    mediaType: "MOVIE",
    title: "Rang De Basanti",
    originalTitle: "रंग दे बसंती",
    releaseYear: 2006,
    genres: ["Drama", "History", "Crime"],
    countries: ["India"],
    rating: 8.1,
    voteCount: 126000,
    popularityScore: 96.0,
    synopsis: "A British filmmaker casts carefree Delhi university students in a documentary on Indian freedom fighters, awakening a fierce political conscience when corruption claims the life of their close friend.",
    tropeTags: "bollywood youth awakening revolution friendship patriotism emotional music masterpiece"
  },
  {
    slug: "jab-we-met",
    wikiPage: "Jab_We_Met",
    mediaType: "MOVIE",
    title: "Jab We Met",
    originalTitle: "जब वी मेट",
    releaseYear: 2007,
    genres: ["Romance", "Comedy", "Drama"],
    countries: ["India"],
    rating: 7.9,
    voteCount: 58000,
    popularityScore: 95.5,
    synopsis: "Heartbroken industrialist Aditya boards a train aimlessly and meets bubbly, free-spirited Geet, sparking a chaotic cross-country journey that heals them both and blossoms into unforgettable romance.",
    tropeTags: "bollywood rom-com romantic comedy train journey opposites attract feel-good classic"
  },
  {
    slug: "lagaan",
    wikiPage: "Lagaan",
    mediaType: "MOVIE",
    title: "Lagaan",
    originalTitle: "लगान",
    releaseYear: 2001,
    genres: ["Drama", "Sport", "History", "Musical"],
    countries: ["India"],
    rating: 8.1,
    voteCount: 123000,
    popularityScore: 95.5,
    synopsis: "In drought-stricken 1893 colonial India, courageous villager Bhuvan leads an underdog team of peasants to challenge arrogant British officers to a high-stakes cricket match to cancel crushing taxes.",
    tropeTags: "bollywood period drama cricket underdog victory colonial india epic musical"
  },
  {
    slug: "swades",
    wikiPage: "Swades",
    mediaType: "MOVIE",
    title: "Swades",
    originalTitle: "स्वदेस",
    releaseYear: 2004,
    genres: ["Drama", "Adventure"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 99000,
    popularityScore: 95.0,
    synopsis: "Successful NASA engineer Mohan Bhargava returns to rural India to bring his beloved nanny home, only to rediscover his roots and engineer hydroelectric power for a struggling village.",
    tropeTags: "bollywood heartfelt drama homecoming social change inspiring realistic masterpiece"
  },
  {
    slug: "om-shanti-om",
    wikiPage: "Om_Shanti_Om",
    mediaType: "MOVIE",
    title: "Om Shanti Om",
    originalTitle: "ओम शांति ओम",
    releaseYear: 2007,
    genres: ["Romance", "Comedy", "Drama", "Musical", "Thriller"],
    countries: ["India"],
    rating: 6.8,
    voteCount: 47000,
    popularityScore: 93.0,
    synopsis: "A 1970s junior film artist murdered alongside his secret superstar crush is reincarnated thirty years later as a famous actor who stages an elaborate cinematic plot to expose her killer.",
    tropeTags: "bollywood reincarnation masala romance thriller revenge 70s nostalgia music"
  },
  {
    slug: "chak-de-india",
    wikiPage: "Chak_De!_India",
    mediaType: "MOVIE",
    title: "Chak De! India",
    originalTitle: "चक दे! इंडिया",
    releaseYear: 2007,
    genres: ["Sport", "Drama"],
    countries: ["India"],
    rating: 8.1,
    voteCount: 87000,
    popularityScore: 95.5,
    synopsis: "Disgraced former hockey captain Kabir Khan coaches a fractured Indian women's national hockey team, forging bitter rivals into unified World Cup champions to redeem his name.",
    tropeTags: "bollywood sports drama hockey underdog teamwork coach redemption inspirational"
  },

  // --- Tamil, Telugu & Malayalam Classics (10) ---
  {
    slug: "96-tamil-2018",
    wikiPage: "96_(film)",
    mediaType: "MOVIE",
    title: "96",
    originalTitle: "96",
    releaseYear: 2018,
    genres: ["Romance", "Drama"],
    countries: ["India"],
    rating: 8.5,
    voteCount: 39000,
    popularityScore: 95.0,
    synopsis: "Twenty-two years after graduating, travel photographer Ram and his high school sweetheart Jaanu reunite for one poignant night in Chennai during a school reunion, reliving unspoken first love and nostalgia.",
    tropeTags: "tamil classic romantic drama first love reunion nostalgia bittersweet emotional"
  },
  {
    slug: "super-deluxe",
    wikiPage: "Super_Deluxe_(film)",
    mediaType: "MOVIE",
    title: "Super Deluxe",
    originalTitle: "சூப்பர் டீலக்ஸ்",
    releaseYear: 2019,
    genres: ["Drama", "Thriller", "Comedy", "Crime"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 19000,
    popularityScore: 92.5,
    synopsis: "Over one surreal day in Chennai, four wildly intersecting stories—an unfaithful wife hiding a corpse, a trans woman returning to her family, a troubled priest, and teens encountering an alien secret—collide in dark comedy.",
    tropeTags: "tamil hyperlink anthology dark comedy thriller unexpected twists philosophical"
  },
  {
    slug: "asuran",
    wikiPage: "Asuran_(2019_film)",
    mediaType: "MOVIE",
    title: "Asuran",
    originalTitle: "அசுரன்",
    releaseYear: 2019,
    genres: ["Action", "Drama"],
    countries: ["India"],
    rating: 8.4,
    voteCount: 34000,
    popularityScore: 94.5,
    synopsis: "When his hot-headed son commits a desperate act against a ruthless landlord over land disputes, quiet farmer Sivasamy flees into the forest with his family, forced to unleash his ferocious hidden past.",
    tropeTags: "tamil action drama revenge family protection hidden past intense gritty"
  },
  {
    slug: "rangasthalam",
    wikiPage: "Rangasthalam",
    mediaType: "MOVIE",
    title: "Rangasthalam",
    originalTitle: "రంగస్థలం",
    releaseYear: 2018,
    genres: ["Action", "Drama", "Thriller"],
    countries: ["India"],
    rating: 8.2,
    voteCount: 28000,
    popularityScore: 93.5,
    synopsis: "Set in a 1980s Andhra village ruled by a corrupt landlord for thirty years, carefree partially deaf mechanic Chitti Babu teams up with his idealistic brother to challenge tyranny, leading to a shattering twist.",
    tropeTags: "telugu action drama rural politics brotherhood revenge unexpected twist blockbuster"
  },
  {
    slug: "jersey-2019",
    wikiPage: "Jersey_(2019_film)",
    mediaType: "MOVIE",
    title: "Jersey",
    originalTitle: "జెర్సీ",
    releaseYear: 2019,
    genres: ["Drama", "Sport"],
    countries: ["India"],
    rating: 8.5,
    voteCount: 23000,
    popularityScore: 94.0,
    synopsis: "A talented but failed cricketer in his mid-thirties risks everything to return to the pitch solely to afford a prized Indian team jersey for his young son's birthday.",
    tropeTags: "telugu sports drama cricket father son emotional comeback inspirational tearjerker"
  },
  {
    slug: "mahanati",
    wikiPage: "Mahanati",
    mediaType: "MOVIE",
    title: "Mahanati",
    originalTitle: "మహానటి",
    releaseYear: 2018,
    genres: ["Drama", "History", "Romance"],
    countries: ["India"],
    rating: 8.4,
    voteCount: 16000,
    popularityScore: 92.5,
    synopsis: "An ambitious journalist pieces together the meteoric rise, golden-era stardom, turbulent marriage, and tragic decline of legendary South Indian actress Savitri.",
    tropeTags: "telugu biographical drama classic cinema tragedy romance inspiring"
  },
  {
    slug: "drishyam-malayalam-2013",
    wikiPage: "Drishyam",
    mediaType: "MOVIE",
    title: "Drishyam (Malayalam)",
    originalTitle: "ദൃശ്യം",
    releaseYear: 2013,
    genres: ["Crime", "Drama", "Mystery", "Thriller"],
    countries: ["India"],
    rating: 8.3,
    voteCount: 44000,
    popularityScore: 95.5,
    synopsis: "Georgekutty, a self-educated cable operator in Kerala, orchestrates a brilliant cinematic alibi to shield his terrified family when a sinister blackmailer disappears—outwitting the ruthless Inspector General.",
    tropeTags: "malayalam thriller drama crime mystery suspense family protection clever alibi twist"
  },
  {
    slug: "kumbalangi-nights",
    wikiPage: "Kumbalangi_Nights",
    mediaType: "MOVIE",
    title: "Kumbalangi Nights",
    originalTitle: "കുമ്പളങ്ങി നൈറ്റ്സ്",
    releaseYear: 2019,
    genres: ["Drama", "Comedy", "Romance", "Thriller"],
    countries: ["India"],
    rating: 8.5,
    voteCount: 28000,
    popularityScore: 94.5,
    synopsis: "Four estranged brothers living in a dysfunctional lakeside home in Kumbalangi slowly mend their bond through love and empathy while confronting a chilling, controlling brother-in-law.",
    tropeTags: "malayalam slice of life drama brotherhood romance thriller realistic masterpiece"
  },
  {
    slug: "premam-2015",
    wikiPage: "Premam",
    mediaType: "MOVIE",
    title: "Premam",
    originalTitle: "പ്രേമം",
    releaseYear: 2015,
    genres: ["Romance", "Comedy", "Drama"],
    countries: ["India"],
    rating: 8.3,
    voteCount: 27000,
    popularityScore: 94.0,
    synopsis: "Following George across three stages of life—from awkward teenage crushes to college romance with beloved lecturer Malar and mature adulthood—this Malayalam cult hit captures love's bittersweet surprises.",
    tropeTags: "malayalam romantic comedy coming of age college first love nostalgic music"
  },
  {
    slug: "manichitrathazhu",
    wikiPage: "Manichitrathazhu",
    mediaType: "MOVIE",
    title: "Manichitrathazhu",
    originalTitle: "മണിച്ചിത്രത്താഴ്",
    releaseYear: 1993,
    genres: ["Horror", "Mystery", "Thriller", "Comedy", "Musical"],
    countries: ["India"],
    rating: 8.7,
    voteCount: 15000,
    popularityScore: 94.5,
    synopsis: "When newlyweds unlock a forbidden chamber inside an ancestral Kerala mansion, eerie events unfold until an eccentric psychiatrist uncovers a gripping psychological and folklore mystery.",
    tropeTags: "malayalam thriller psychological horror mystery folklore mansion split personality classic"
  },

  // --- Top K-Dramas & Anime (7) ---
  {
    slug: "crash-landing-on-you",
    wikiPage: "Crash_Landing_on_You",
    mediaType: "SERIES",
    title: "Crash Landing on You",
    originalTitle: "사랑의 불시착",
    releaseYear: 2019,
    genres: ["Romance", "Drama", "Comedy"],
    countries: ["South Korea"],
    rating: 8.7,
    voteCount: 52000,
    popularityScore: 97.5,
    synopsis: "After a freak paragliding storm sweeps South Korean heiress Yoon Se-ri across the DMZ into North Korea, upright army captain Ri Jeong-hyeok hides and protects her, igniting a deeply emotional forbidden romance.",
    tropeTags: "kdrama korean romance drama forbidden love forced proximity heartwarming emotional"
  },
  {
    slug: "goblin-kdrama",
    wikiPage: "Guardian:_The_Lonely_and_Great_God",
    mediaType: "SERIES",
    title: "Guardian: The Lonely and Great God",
    originalTitle: "도깨비",
    releaseYear: 2016,
    genres: ["Fantasy", "Romance", "Drama", "Comedy"],
    countries: ["South Korea"],
    rating: 8.6,
    voteCount: 41000,
    popularityScore: 97.0,
    synopsis: "Also known as Goblin, an immortal 939-year-old protector cursed to wander Earth seeks his fated human bride to end his eternity—only to fall deeply in love with cheerful high schooler Ji Eun-tak alongside a quirky Grim Reaper.",
    tropeTags: "goblin kdrama korean romance drama fantasy supernatural bittersweet immortal love bromance"
  },
  {
    slug: "vincenzo-kdrama",
    wikiPage: "Vincenzo_(TV_series)",
    mediaType: "SERIES",
    title: "Vincenzo",
    originalTitle: "빈센조",
    releaseYear: 2021,
    genres: ["Crime", "Drama", "Comedy", "Action", "Thriller"],
    countries: ["South Korea"],
    rating: 8.4,
    voteCount: 31000,
    popularityScore: 96.0,
    synopsis: "A sharp-suited Korean-Italian mafia consigliere returns to Seoul to recover hidden gold beneath a quirky plaza and teams up with a fiery lawyer to unleash ruthless justice on a corrupt conglomerate.",
    tropeTags: "kdrama korean mafia dark comedy anti-hero revenge thriller stylish"
  },
  {
    slug: "demon-slayer",
    wikiPage: "Demon_Slayer:_Kimetsu_no_Yaiba_(TV_series)",
    mediaType: "SERIES",
    title: "Demon Slayer: Kimetsu no Yaiba",
    originalTitle: "鬼滅の刃",
    releaseYear: 2019,
    genres: ["Anime", "Action", "Fantasy", "Adventure"],
    countries: ["Japan"],
    rating: 8.6,
    voteCount: 165000,
    popularityScore: 98.5,
    synopsis: "After demons slaughter his family and transform his younger sister Nezuko into a demon, compassionate Tanjiro Kamado joins the Demon Slayer Corps to find a cure and avenge his loved ones.",
    tropeTags: "anime action fantasy swordsmanship sibling bond dark fantasy stunning animation"
  },
  {
    slug: "jujutsu-kaisen",
    wikiPage: "Jujutsu_Kaisen_(TV_series)",
    mediaType: "SERIES",
    title: "Jujutsu Kaisen",
    originalTitle: "呪術廻戦",
    releaseYear: 2020,
    genres: ["Anime", "Action", "Fantasy", "Supernatural"],
    countries: ["Japan"],
    rating: 8.5,
    voteCount: 145000,
    popularityScore: 98.0,
    synopsis: "High schooler Yuji Itadori swallows a cursed talisman to save his friends, becoming the host of the King of Curses and entering Tokyo Jujutsu High to fight terrifying supernatural threats.",
    tropeTags: "anime action supernatural curses sorcery dark fantasy high octane fights"
  },
  {
    slug: "fullmetal-alchemist-brotherhood",
    wikiPage: "Fullmetal_Alchemist:_Brotherhood",
    tvmazeId: 1094,
    mediaType: "SERIES",
    title: "Fullmetal Alchemist: Brotherhood",
    originalTitle: "鋼の錬金術師",
    releaseYear: 2009,
    genres: ["Anime", "Action", "Adventure", "Fantasy", "Drama"],
    countries: ["Japan"],
    rating: 9.1,
    voteCount: 215000,
    popularityScore: 98.5,
    synopsis: "After a forbidden alchemy ritual costs Edward and Alphonse Elric their bodies, the two brothers search for the Philosopher's Stone, uncovering a dark nationwide military conspiracy.",
    tropeTags: "anime action fantasy brotherhood conspiracy masterpiece emotional adventure"
  },
  {
    slug: "suzume",
    wikiPage: "Suzume",
    mediaType: "MOVIE",
    title: "Suzume",
    originalTitle: "すずめの戸締まり",
    releaseYear: 2022,
    genres: ["Anime", "Adventure", "Fantasy", "Drama", "Romance"],
    countries: ["Japan"],
    rating: 7.6,
    voteCount: 62000,
    popularityScore: 95.0,
    synopsis: "Teenager Suzume helps a mysterious young man transformed into a three-legged chair travel across Japan to lock supernatural doors unleashing devastating earthquakes before disaster strikes.",
    tropeTags: "anime makoto shinkai fantasy road trip emotional healing adventure romance"
  },

  // --- Popular Out-of-India Movies & Series (8) ---
  {
    slug: "the-shawshank-redemption",
    wikiPage: "The_Shawshank_Redemption",
    mediaType: "MOVIE",
    title: "The Shawshank Redemption",
    originalTitle: null,
    releaseYear: 1994,
    genres: ["Drama", "Crime"],
    countries: ["United States"],
    rating: 9.3,
    voteCount: 2980000,
    popularityScore: 99.8,
    synopsis: "Wrongfully convicted banker Andy Dufresne endures decades inside brutal Shawshank State Penitentiary, forging an unbreakable friendship with Red while quietly orchestrating an ingenious escape.",
    tropeTags: "prison escape friendship hope redemption drama masterpiece unexpected twist"
  },
  {
    slug: "pulp-fiction",
    wikiPage: "Pulp_Fiction",
    mediaType: "MOVIE",
    title: "Pulp Fiction",
    originalTitle: null,
    releaseYear: 1994,
    genres: ["Crime", "Drama", "Thriller"],
    countries: ["United States"],
    rating: 8.9,
    voteCount: 2300000,
    popularityScore: 98.5,
    synopsis: "Quentin Tarantino weaves non-linear tales of two philosophical hitmen, a boxer on the run, a gangster's enigmatic wife, and small-time diner robbers across Los Angeles' criminal underworld.",
    tropeTags: "non-linear neo-noir dark comedy crime cult classic dialogue"
  },
  {
    slug: "fight-club",
    wikiPage: "Fight_Club",
    mediaType: "MOVIE",
    title: "Fight Club",
    originalTitle: null,
    releaseYear: 1999,
    genres: ["Drama", "Thriller", "Mystery"],
    countries: ["United States"],
    rating: 8.8,
    voteCount: 2420000,
    popularityScore: 98.5,
    synopsis: "An insomniac office worker and charismatic soap maker Tyler Durden launch an underground fighting club that spirals into a subversive anti-capitalist movement hiding a mind-bending psychological twist.",
    tropeTags: "psychological thriller mind-bending unreliable narrator twist dark satire cult classic"
  },
  {
    slug: "whiplash-2014",
    wikiPage: "Whiplash_(2014_film)",
    mediaType: "MOVIE",
    title: "Whiplash",
    originalTitle: null,
    releaseYear: 2014,
    genres: ["Drama", "Music", "Thriller"],
    countries: ["United States"],
    rating: 8.5,
    voteCount: 1040000,
    popularityScore: 97.0,
    synopsis: "Ambitious young jazz drummer Andrew Neiman pushes himself to the brink of madness under the abusive, perfectionist mentorship of ruthless conservatory conductor Terence Fletcher.",
    tropeTags: "obsession music psychological intensity mentor rivalry thrilling climax drama"
  },
  {
    slug: "knives-out",
    wikiPage: "Knives_Out",
    mediaType: "MOVIE",
    title: "Knives Out",
    originalTitle: null,
    releaseYear: 2019,
    genres: ["Mystery", "Comedy", "Crime", "Drama", "Thriller"],
    countries: ["United States"],
    rating: 7.9,
    voteCount: 810000,
    popularityScore: 96.5,
    synopsis: "When wealthy crime novelist Harlan Thrombey dies right after his 85th birthday, eccentric detective Benoit Blanc investigates his greedy, scheming family in a razor-sharp modern whodunit filled with twists.",
    tropeTags: "whodunit murder mystery detective ensemble comedy unexpected twists clever"
  },
  {
    slug: "stranger-things",
    wikiPage: "Stranger_Things",
    tvmazeId: 2993,
    mediaType: "SERIES",
    title: "Stranger Things",
    originalTitle: null,
    releaseYear: 2016,
    genres: ["Science-Fiction", "Horror", "Drama", "Mystery", "Thriller"],
    countries: ["United States"],
    rating: 8.7,
    voteCount: 1410000,
    popularityScore: 99.0,
    synopsis: "After a young boy vanishes in 1980s Hawkins, Indiana, his friends and a telekinetic girl named Eleven uncover secret government experiments, terrifying monsters, and an alternate dimension called the Upside Down.",
    tropeTags: "80s nostalgia sci-fi supernatural mystery kids friendship monsters alternate dimension"
  },
  {
    slug: "breaking-bad",
    wikiPage: "Breaking_Bad",
    tvmazeId: 169,
    mediaType: "SERIES",
    title: "Breaking Bad",
    originalTitle: null,
    releaseYear: 2008,
    genres: ["Crime", "Drama", "Thriller"],
    countries: ["United States"],
    rating: 9.5,
    voteCount: 2250000,
    popularityScore: 99.9,
    synopsis: "Diagnosed with terminal cancer, underpaid high school chemistry teacher Walter White partners with former student Jesse Pinkman to cook crystal meth, spiraling into ruthless drug kingpin Heisenberg.",
    tropeTags: "crime drama anti-hero transformation cartel suspense intense thriller masterpiece"
  },
  {
    slug: "sherlock-series",
    wikiPage: "Sherlock_(TV_series)",
    tvmazeId: 335,
    mediaType: "SERIES",
    title: "Sherlock",
    originalTitle: null,
    releaseYear: 2010,
    genres: ["Mystery", "Crime", "Drama", "Thriller"],
    countries: ["United Kingdom"],
    rating: 9.1,
    voteCount: 1030000,
    popularityScore: 98.0,
    synopsis: "In modern-day London, brilliant eccentric consulting detective Sherlock Holmes and army veteran Dr. John Watson solve baffling crimes while matching wits against criminal mastermind Jim Moriarty.",
    tropeTags: "detective mystery crime genius deductions london whodunit thriller bromance"
  }
];

function normalizeTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sqlString(value: string | null | undefined): string {
  if (value === null || value === undefined) return "NULL";
  return `'${value.replace(/'/g, "''")}'`;
}

async function fetchVerifiedPoster(entry: CuratedEntry): Promise<string | null> {
  // For TV series / anime series, prefer TVmaze portrait posters when available (avoids Wikipedia SVG logos)
  if (entry.mediaType === "SERIES") {
    if (entry.tvmazeId) {
      try {
        const res = await fetch(`https://api.tvmaze.com/shows/${entry.tvmazeId}`);
        if (res.ok) {
          const show = (await res.json()) as any;
          const img = show?.image?.medium || show?.image?.original;
          if (typeof img === "string" && img.startsWith("https://")) {
            return img;
          }
        }
      } catch (err) {
        console.warn(`TVmaze fetch failed for ${entry.title}:`, err);
      }
    }

    try {
      const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(entry.title)}`);
      if (res.ok) {
        const show = (await res.json()) as any;
        const img = show?.image?.medium || show?.image?.original;
        if (typeof img === "string" && img.startsWith("https://")) {
          return img;
        }
      }
    } catch (err) {
      console.warn(`TVmaze search failed for ${entry.title}:`, err);
    }
  }

  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(entry.wikiPage)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "SFinder-Catalog-Seeder/1.0 (https://github.com/programmer-kunal/S-Finder)",
        "Accept": "application/json"
      }
    });
    if (res.ok) {
      const data = (await res.json()) as any;
      const thumb = data?.thumbnail?.source || data?.originalimage?.source;
      if (typeof thumb === "string" && thumb.startsWith("https://")) {
        return thumb;
      }
    }
  } catch (err) {
    console.warn(`Wikipedia fetch failed for ${entry.title}:`, err);
  }

  return null;
}

async function main() {
  const now = Date.now();
  const seenSlugs = new Set<string>();
  const uniqueCatalog: CuratedEntry[] = [];
  for (const entry of CURATED_CATALOG) {
    if (!seenSlugs.has(entry.slug)) {
      seenSlugs.add(entry.slug);
      uniqueCatalog.push(entry);
    }
  }

  const sqlStatements: string[] = [
    "-- S Finder Custom Curated Catalog Seed Script (Idempotent UPSERT)",
    `-- Generated: ${new Date(now).toISOString()}`,
    `-- Total curated records: ${uniqueCatalog.length}`,
    "-- Triggers trg_catalog_ai and trg_catalog_au automatically maintain 1:1 FTS5 synchronization.",
    ""
  ];

  let postersFound = 0;
  for (const entry of uniqueCatalog) {
    const posterUrl = await fetchVerifiedPoster(entry);
    if (posterUrl) postersFound++;
    console.log(`[${posterUrl ? "POSTER OK" : "NO POSTER"}] ${entry.title} (${entry.releaseYear}) -> ${posterUrl || "NULL"}`);

    const id = `custom-${entry.slug}`;
    const provider = "CUSTOM";
    const providerId = entry.slug;
    const normTitle = normalizeTitle(entry.title);
    const genresJson = JSON.stringify(entry.genres);
    const primaryGenre = entry.genres[0] || null;
    const countriesJson = JSON.stringify(entry.countries);
    const primaryCountry = entry.countries[0] || null;
    const catalogSource = "S Finder Curated Collection (Wikipedia / Community)";

    const stmt = `INSERT INTO catalog_items (
  id, provider, provider_id, media_type, title, original_title,
  normalized_title, release_year, genres_json, primary_genre,
  countries_json, primary_country, synopsis, rating, vote_count,
  popularity_score, poster_url, catalog_source, trope_tags,
  provider_updated_at, indexed_at
) VALUES (
  ${sqlString(id)}, ${sqlString(provider)}, ${sqlString(providerId)}, ${sqlString(entry.mediaType)}, ${sqlString(entry.title)}, ${sqlString(entry.originalTitle)},
  ${sqlString(normTitle)}, ${entry.releaseYear}, ${sqlString(genresJson)}, ${sqlString(primaryGenre)},
  ${sqlString(countriesJson)}, ${sqlString(primaryCountry)}, ${sqlString(entry.synopsis)}, ${entry.rating}, ${entry.voteCount},
  ${entry.popularityScore}, ${sqlString(posterUrl)}, ${sqlString(catalogSource)}, ${sqlString(entry.tropeTags)},
  ${now}, ${now}
)
ON CONFLICT(id) DO UPDATE SET
  provider = excluded.provider,
  provider_id = excluded.provider_id,
  media_type = excluded.media_type,
  title = excluded.title,
  original_title = excluded.original_title,
  normalized_title = excluded.normalized_title,
  release_year = excluded.release_year,
  genres_json = excluded.genres_json,
  primary_genre = excluded.primary_genre,
  countries_json = excluded.countries_json,
  primary_country = excluded.primary_country,
  synopsis = excluded.synopsis,
  rating = excluded.rating,
  vote_count = excluded.vote_count,
  popularity_score = excluded.popularity_score,
  poster_url = COALESCE(excluded.poster_url, catalog_items.poster_url),
  catalog_source = excluded.catalog_source,
  trope_tags = excluded.trope_tags,
  provider_updated_at = excluded.provider_updated_at,
  indexed_at = excluded.indexed_at;
`;
    sqlStatements.push(stmt);
  }

  const outPath = path.resolve(__dirname, "seed_custom_catalog.sql");
  fs.writeFileSync(outPath, sqlStatements.join("\n"), "utf8");
  console.log(`\nGenerated ${outPath} with ${uniqueCatalog.length} entries (${postersFound}/${uniqueCatalog.length} with verified HTTPS posters).`);
}

main().catch(err => {
  console.error("Failed to generate seed SQL:", err);
  process.exit(1);
});
