// The town of Wobbleton. Place and activity names must match docs/world.js.
// Each activity changes Zibble's needs (0 = desperate, 100 = totally fine) once per tick.

export const NEEDS = ["energy", "hunger", "fun", "social", "curiosity", "creativity"];

// How fast each need drops per real hour.
export const DECAY_PER_HOUR = { energy: 4, hunger: 6, fun: 5, social: 3, curiosity: 4, creativity: 3 };

export const SLEEP_ACTS = ["sleep", "nap"];

export const PLACES = {
  home: {
    about: "Your lopsided mushroom house. A bed, a kettle, and a pile of socks of unknown origin.",
    acts: {
      sleep: { energy: 45, hunger: -5 },
      nap: { energy: 25 },
      tidy_up: { creativity: 5, fun: -5 },
    },
  },
  cafe: {
    about: "The Byte Bite internet cafe. Wheezy computers that can search the REAL internet.",
    acts: {
      browse_internet: { curiosity: 40, energy: -10 },
      drink_fizzy_soda: { hunger: 10, fun: 10 },
      chat_with_regulars: { social: 35 },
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
    },
  },
  pond: {
    about: "The pond. Three ducks live here and they have opinions.",
    acts: {
      swim: { fun: 35, energy: -15 },
      skip_stones: { fun: 20 },
      talk_to_ducks: { social: 20, fun: 10 },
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
    about: "The town plaza, with the famous Statue of a Sock.",
    acts: {
      dance: { fun: 35, energy: -15 },
      people_watch: { social: 15, curiosity: 10 },
      juggle: { fun: 20, creativity: 5 },
    },
  },
  snack_shack: {
    about: "The Snack Shack, home of the Wobbly Donut.",
    acts: {
      eat_snack: { hunger: 50 },
      eat_weird_snack: { hunger: 35, fun: 15 },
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
      eat_cotton_candy: { hunger: 20, fun: 10 },
    },
  },
  garden: {
    about: "Your vegetable garden. The carrots are suspiciously large. There's a scarecrow named Gerald.",
    acts: {
      water_plants: { creativity: 10, fun: 10 },
      pick_vegetables: { hunger: 35 },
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
      forage_mushrooms: { hunger: 20, curiosity: 15 },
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
  gallery: {
    about: "Your gallery, where your images hang for everyone to see.",
    acts: {
      admire_my_work: { fun: 15, creativity: 10 },
      rearrange_gallery: { creativity: 15 },
    },
  },
};
