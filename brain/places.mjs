// The town of Wobbleton. Place and activity names must match docs/world.js.
// Each activity changes Zibble's needs (0 = desperate, 100 = totally fine) once per tick.

// hunger and thirst: 0 = starving / parched, 100 = full. Eating and drinking are the ONLY way to refill them.
export const NEEDS = ["energy", "hunger", "thirst", "fun", "social", "curiosity", "creativity"];

// How fast each need drops per real hour.
export const DECAY_PER_HOUR = { energy: 4, hunger: 6, thirst: 8, fun: 5, social: 3, curiosity: 4, creativity: 3 };

// He never sleeps: only short naps.
export const SLEEP_ACTS = ["nap"];

// What things cost, in coins. If he can't pay, he doesn't get it.
export const PRICES = { eat_snack: 6, eat_weird_snack: 5, drink_fizzy_soda: 3, eat_cotton_candy: 4, use_vending_machine: 5 };

// Crops he can plant in the garden. hours = real hours of watered growing until ripe.
export const CROPS = {
  radish: { hours: 2, yield: 2, food: 10, sell: 2 },
  carrot: { hours: 3, yield: 3, food: 15, sell: 3 },
  tomato: { hours: 4, yield: 3, food: 15, sell: 4 },
  potato: { hours: 6, yield: 4, food: 25, sell: 5 },
  corn: { hours: 8, yield: 3, food: 30, sell: 7 },
  pumpkin: { hours: 12, yield: 1, food: 60, sell: 18 },
};
export const PLOTS = 6;

// Old Tom's General Store: things Zibble can buy and place anywhere in Wobbleton (prices in coins).
export const CATALOG = {
  rock: 2, flower: 3, mushroom: 4, flag: 5, sign: 5, tree: 6, snowman: 6, lamp: 8,
  birdhouse: 10, campfire: 10, bench: 12, picnic_table: 15, swing: 18, telescope: 25, statue: 30, fountain: 40,
};
// Building a whole new place needs materials.
export const BUILD_COST = 25;

// Jobs: a shift pays real coins (more as he gets better at it), but only while the place is open (Wobbleton time).
export const JOBS = {
  work_shift_at_cafe: { job: "barista", boss: "mabel", pay: 14, open: 7, close: 22 },
  work_shift_at_library: { job: "book shelver", boss: "hoot", pay: 12, open: 9, close: 19 },
  work_shift_at_snack_shack: { job: "cook", boss: "biscuit", pay: 16, open: 10, close: 23 },
  work_night_shift_at_store: { job: "night stocker", boss: "tom", pay: 11, open: 22, close: 8 }, // wraps past midnight
};
/** Is this job open at this hour? (handles night shifts that wrap past midnight) */
export const jobOpen = (j, hour) => (j.open < j.close ? hour >= j.open && hour < j.close : hour >= j.open || hour < j.close);

export const PLACES = {
  home: {
    about: "Your lopsided mushroom house. A comfy chair, a kettle, a little kitchen, and a pile of socks of unknown origin.",
    acts: {
      nap: { energy: 40 },
      cook_and_eat: {}, // eats food from his bag; how much it fills him depends on the food
      tidy_up: { creativity: 5, fun: -5 },
    },
  },
  cafe: {
    about: "The Byte Bite internet cafe. Wheezy computers that can search the REAL internet. Fizzy soda: 3 coins.",
    acts: {
      browse_internet: { curiosity: 40, energy: -10 },
      drink_fizzy_soda: { thirst: 35, fun: 10, energy: 5 },
      chat_with_regulars: { social: 35 },
      work_shift_at_cafe: { energy: -15, social: 10 }, // a real job: pays coins (see JOBS)
    },
  },
  studio: {
    about: "The Splat Studio. Paint on every surface. This is where you can make images and websites.",
    acts: {
      paint: { creativity: 40, energy: -10 },
      build_website: { creativity: 45, energy: -15 },
      doodle: { creativity: 20, fun: 10 },
    },
  },
  library: {
    about: "The Wobbleton library. Smells like old paper and mild confusion.",
    acts: {
      read_book: { curiosity: 30, fun: 5 },
      study_something: { curiosity: 35, energy: -10 },
      work_shift_at_library: { energy: -10, curiosity: 5 },
    },
  },
  pond: {
    about: "The pond. Three ducks live here and they have opinions.",
    acts: {
      swim: { fun: 35, energy: -15 },
      skip_stones: { fun: 20 },
      talk_to_ducks: { social: 20, fun: 10 },
      drink_water: { thirst: 45 }, // free, clean pond water (the ducks don't mind)
    },
  },
  tower: {
    about: "Wobble Tower, a rickety lookout. You fly up with your propeller hat.",
    acts: {
      stargaze: { curiosity: 15, fun: 15 },
      yell_into_the_void: { fun: 25, social: 5 },
    },
  },
  plaza: {
    about: "The town plaza, with the famous Statue of a Sock and a humming vending machine (5 coins: a random snack + drink).",
    acts: {
      dance: { fun: 35, energy: -15 },
      people_watch: { social: 15, curiosity: 10 },
      juggle: { fun: 20, creativity: 5 },
      use_vending_machine: { hunger: 25, thirst: 25, energy: 6 },
      build_something_new: { creativity: 30, fun: 10, energy: -10 }, // he designs and builds a new place/decorations for Wobbleton
    },
  },
  snack_shack: {
    about: "The Snack Shack, home of the Wobbly Donut. Snack 6 coins, weird snack 5 coins. Its market stall buys your crops, fish and mushrooms.",
    acts: {
      eat_snack: { hunger: 50, energy: 8 },
      eat_weird_snack: { hunger: 35, fun: 15, energy: 6 },
      sell_at_market: { social: 10 }, // sells produce from his bag for coins
      work_shift_at_snack_shack: { energy: -15, hunger: 15 }, // includes a free staff meal
    },
  },
  clock_tower: {
    about: "The Wobbleton clock tower. Its big clock always shows the real time, and its bell rings every hour.",
    acts: {
      check_the_time: { curiosity: 10, fun: 5 },
      ring_the_bell: { fun: 25, social: 10, energy: -5 },
    },
  },
  fairground: {
    about: "The Wobbleton fairground, with a squeaky ferris wheel and a cotton candy cart.",
    acts: {
      ride_ferris_wheel: { fun: 40, energy: -5 },
      eat_cotton_candy: { hunger: 15, fun: 15, energy: 10 },
    },
  },
  garden: {
    about: "Your vegetable garden: 6 plots. Plant crops, water them or they die, harvest when ripe. Gerald the scarecrow guards it.",
    acts: {
      plant_seeds: { creativity: 10 },
      water_plants: { fun: 5, creativity: 5 },
      pick_vegetables: { fun: 5 }, // harvests ripe crops into his bag (eat them by cooking at home)
    },
  },
  dock: {
    about: "The old wooden dock at the edge of the island, with a little rowing boat and lots of fish.",
    acts: {
      go_fishing: { fun: 20, curiosity: 10 },
      watch_the_sea: { energy: 15, fun: 5 },
    },
  },
  forest: {
    about: "The Mushroom Forest: tall dark trees, giant mushrooms, and glowing things at night.",
    acts: {
      forage_mushrooms: { curiosity: 10 }, // free wild food for his bag
      hug_a_tree: { social: 15, fun: 10 },
    },
  },
  arcade: {
    about: "The Blip Blop Arcade. Flashing lights, beeping machines, and a claw machine that has never been beaten.",
    acts: {
      play_video_games: { fun: 40, energy: -10 },
      challenge_the_claw_machine: { fun: 25, social: 5 },
    },
  },
  store: {
    about: "Old Tom's General Store. A creaky shop full of things for your town: benches, lamps, swings, statues, fountains...",
    acts: {
      buy_for_town: { creativity: 15, fun: 10 }, // buys an item from the catalog and puts it up somewhere in Wobbleton
      browse_the_shelves: { curiosity: 10, fun: 5 },
      work_night_shift_at_store: { energy: -15, social: 5 }, // night job: stacks Old Tom's shelves (see JOBS)
    },
  },
  gallery: {
    about: "Your gallery, where your images hang for everyone to see.",
    acts: {
      admire_my_work: { fun: 15, creativity: 10 },
      rearrange_gallery: { creativity: 15 },
    },
  },
};
