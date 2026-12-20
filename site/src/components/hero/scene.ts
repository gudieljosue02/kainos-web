/*
 * The hero's stage, in the pixel space of the "hoy" photo (2000 x 1125).
 * "ayer" is registered into it by matching the old monitor in both photos.
 * See the design archive (design/hero-cine) for how these were measured.
 */
export const SCENE = {
  "size": [
    2000,
    1125
  ],
  "match": {
    "scale": 0.5915,
    "x": -197.3,
    "y": 249.4
  },
  "tablet": [
    515,
    177,
    1487,
    905
  ],
  "tabletRadius": 40,
  "screen": [
    547,
    208,
    1455,
    873
  ],
  "path": [
    [
      376,
      404
    ],
    [
      470,
      470
    ],
    [
      640,
      560
    ],
    [
      860,
      620
    ],
    [
      1100,
      590
    ],
    [
      1340,
      470
    ],
    [
      1560,
      330
    ],
    [
      1800,
      180
    ],
    [
      2140,
      -30
    ]
  ],
  "width": 60,
  "ripple": 14,
  "nearest": 0.35,
  "handoff": [
    0.18,
    0.6
  ],
  "camera": {
    "wide": {
      "start": {
        "c": [
          394,
          582
        ],
        "s": [
          0.56,
          0.5
        ],
        "k": 1.72
      },
      "end": {
        "c": [
          1001,
          541
        ],
        "s": [
          0.645,
          0.53
        ],
        "k": 0.78
      },
      "move": [
        0.3,
        0.76
      ],
      "handoff": [
        0.42,
        0.66
      ],
      "focus": [
        0.6,
        0.72
      ],
      "copyB": [
        0.5,
        0.62
      ],
      "copyA": [
        0.24,
        0.36
      ]
    },
    "tall": {
      "start": {
        "c": [
          330,
          520
        ],
        "s": [
          0.5,
          0.62
        ],
        "k": 1.7
      },
      "end": {
        "c": [
          1001,
          541
        ],
        "s": [
          0.5,
          0.72
        ],
        "k": 0.5
      },
      "move": [
        0.28,
        0.74
      ],
      "handoff": [
        0.42,
        0.66
      ],
      "focus": [
        0.6,
        0.72
      ],
      "copyB": [
        0.24,
        0.36
      ],
      "copyA": [
        0.1,
        0.22
      ]
    }
  }
} as const;

export type Scene = typeof SCENE;

export const HERO_IMAGES = {
  ayer: "/hero/ayer.webp",
  /* a small, pre-blurred "ayer" that the room dissolves into as its lights go down */
  ayerSoft: "/hero/ayer-soft.webp",
  hoy: { es: "/hero/hoy-es.webp", en: "/hero/hoy-en.webp" },
} as const;
