/**
 * Scene definitions and hand-authored difference coordinates for Twin Harbor.
 * All coordinates are in logical panel space: 600 x 390.
 */

export const PANEL_WIDTH = 600;
export const PANEL_HEIGHT = 390;
export const DIFFERENCES_PER_SCENE = 7;

export const SCENES = [
  {
    id: 'harbor',
    index: 0,
    title: 'Harbor at Dawn',
    subtitle: 'Quiet tide, lighthouse beam, and early fishing boats',
    difficulty: 'Easy',
    timeLimit: 150,
    differences: [
      {
        id: 'wharf-clock',
        x: 96,
        y: 146,
        r: 24,
        label: 'Wharf Clock Hands',
        hint: 'Check the clock face mounted on the left boathouse.',
      },
      {
        id: 'sky-gull',
        x: 208,
        y: 70,
        r: 24,
        label: 'High Soaring Gull',
        hint: 'Scan the warm dawn sky above the distant headland.',
      },
      {
        id: 'lighthouse-stripe',
        x: 330,
        y: 112,
        r: 24,
        label: 'Lighthouse Middle Stripe',
        hint: 'Count the painted red bands along the lighthouse tower.',
      },
      {
        id: 'signal-pennant',
        x: 504,
        y: 94,
        r: 24,
        label: 'Mast Pennant Color',
        hint: 'Look at the top flag fluttering on the right sailboat mast.',
      },
      {
        id: 'tugboat-porthole',
        x: 368,
        y: 238,
        r: 24,
        label: 'Tugboat Cabin Porthole',
        hint: 'Count the brass windows on the red tugboat cabin.',
      },
      {
        id: 'crate-anchor',
        x: 168,
        y: 300,
        r: 24,
        label: 'Crate Anchor Stamp',
        hint: 'Inspect the wooden cargo crates stacked on the foreground pier.',
      },
      {
        id: 'buoy-lantern',
        x: 522,
        y: 314,
        r: 24,
        label: 'Channel Buoy Beacon',
        hint: 'Examine the floating channel buoy in the lower-right water.',
      },
    ],
  },
  {
    id: 'market',
    index: 1,
    title: 'Lantern Night Market',
    subtitle: 'Glowing paper lanterns, steaming broth, and spice stalls',
    difficulty: 'Medium',
    timeLimit: 165,
    differences: [
      {
        id: 'crescent-star',
        x: 118,
        y: 66,
        r: 24,
        label: 'Star Beside Moon',
        hint: 'Look in the indigo sky right next to the crescent moon.',
      },
      {
        id: 'jade-lantern',
        x: 286,
        y: 96,
        r: 24,
        label: 'Festoon Lantern Color',
        hint: 'Check the fourth hanging lantern along the upper street string.',
      },
      {
        id: 'roof-weathervane',
        x: 474,
        y: 117,
        r: 24,
        label: 'Gable Roof Weathervane',
        hint: 'Look at the brass ornament atop the right market roof.',
      },
      {
        id: 'awning-stripe',
        x: 137,
        y: 214,
        r: 24,
        label: 'Noodle Stall Awning',
        hint: 'Examine the striped fabric awning over the left noodle stall.',
      },
      {
        id: 'pier-sign-number',
        x: 318,
        y: 198,
        r: 24,
        label: 'Pier Signpost Number',
        hint: 'Read the painted wooden street sign in the center plaza.',
      },
      {
        id: 'spice-jar',
        x: 446,
        y: 266,
        r: 24,
        label: 'Cobalt Spice Jar',
        hint: 'Check the middle display shelf inside the right spice shop.',
      },
      {
        id: 'copper-kettle',
        x: 214,
        y: 328,
        r: 24,
        label: 'Crate Copper Kettle',
        hint: 'Look beside the sleeping orange cat on the foreground crate.',
      },
    ],
  },
  {
    id: 'observatory',
    index: 2,
    title: 'Observatory Terrace',
    subtitle: 'Brass telescope dome, sundial plaza, and sunset bay',
    difficulty: 'Hard',
    timeLimit: 180,
    differences: [
      {
        id: 'dome-window',
        x: 156,
        y: 120,
        r: 24,
        label: 'Observatory Drum Window',
        hint: 'Check the round porthole window beneath the observatory dome.',
      },
      {
        id: 'telescope-collar',
        x: 292,
        y: 74,
        r: 24,
        label: 'Telescope Finder Scope',
        hint: 'Inspect the brass telescope barrel extending toward the sky.',
      },
      {
        id: 'distant-sail',
        x: 502,
        y: 102,
        r: 24,
        label: 'Distant Bay Sailboat',
        hint: 'Look across the sunset bay on the far right horizon.',
      },
      {
        id: 'parapet-urn',
        x: 104,
        y: 218,
        r: 24,
        label: 'Balustrade Stone Urn',
        hint: 'Check the left stone parapet wall near the cypress tree.',
      },
      {
        id: 'sundial-numeral',
        x: 282,
        y: 260,
        r: 24,
        label: 'Sundial Plaque Numeral',
        hint: 'Inspect the carved stone sundial in the middle terrace.',
      },
      {
        id: 'citrus-oranges',
        x: 422,
        y: 265,
        r: 24,
        label: 'Potted Citrus Oranges',
        hint: 'Count the bright oranges hanging on the potted right tree.',
      },
      {
        id: 'compass-inlay',
        x: 356,
        y: 338,
        r: 24,
        label: 'Terrace Compass Inlay',
        hint: 'Examine the brass compass medallion inlaid in the terrace floor.',
      },
    ],
  },
];

export function getSceneById(sceneId) {
  return SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
}

export function validateScenes() {
  const issues = [];
  for (const scene of SCENES) {
    if (scene.differences.length !== DIFFERENCES_PER_SCENE) {
      issues.push(`${scene.id}: expected ${DIFFERENCES_PER_SCENE} differences, got ${scene.differences.length}`);
    }
    for (const diff of scene.differences) {
      if (diff.x < diff.r || diff.x > PANEL_WIDTH - diff.r || diff.y < diff.r || diff.y > PANEL_HEIGHT - diff.r) {
        issues.push(`${scene.id}.${diff.id}: coordinates (${diff.x}, ${diff.y}) outside panel bounds`);
      }
    }
  }
  return issues;
}
