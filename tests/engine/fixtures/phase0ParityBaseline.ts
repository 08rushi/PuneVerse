// Independent Phase 0 parity baseline captured from pre-migration main 4fcf7e89d1533e8ae3c301c07abc0aff0ef93d79
// Source snapshot SHA-256: 84f8bc6fc993e94ddcbf9cb2424da0aecbcc2eefe7e11c2d9e758fa51f95a9a1
export const PHASE0_PARITY_BASELINE = {
  "baselineCommitSha": "4fcf7e89d1533e8ae3c301c07abc0aff0ef93d79",
  "extractionMethod": "deterministic-ts-module-import-and-tsx-source-constants",
  "worldBounds": {
    "minX": -19.5,
    "maxX": 19.5,
    "minZ": -9.5,
    "maxZ": 11.5
  },
  "surfaces": {
    "tileSizeM": 8,
    "tileScale": 8,
    "tileTopYM": 0.16,
    "pavementTopYM": 0.16,
    "groundPlane": {
      "geometryArgs": [
        140,
        140
      ],
      "position": [
        0,
        -0.02,
        0
      ],
      "rotation": [
        -1.5707963267948966,
        0,
        0
      ],
      "materialType": "MeshLambertMaterial",
      "color": "#879b77"
    }
  },
  "lightingAndBackground": {
    "backgroundColor": "#cfe4f7",
    "shadows": false,
    "hemisphereLight": {
      "skyColor": "#eef6ff",
      "groundColor": "#6c7464",
      "intensity": 1
    },
    "directionalLight": {
      "position": [
        26,
        40,
        22
      ],
      "intensity": 1.35,
      "castShadow": false
    }
  },
  "player": {
    "assetPath": "/assets/models/character/Casual_Male.gltf",
    "targetHeightM": 1.75,
    "initialEstimatedScale": 0.525,
    "collisionRadiusM": 0.3,
    "walkSpeedMps": 3,
    "maxSimDeltaS": 0.05,
    "yawSmoothingRate": 12,
    "crossfadeSeconds": 0.2,
    "spawn": {
      "x": 0,
      "y": 0.16,
      "z": 5.8,
      "yawRad": 3.141592653589793,
      "heightCalibrationRule": "scale = rawHeight > 0.1 ? 1.75 / rawHeight : 0.525; spawnY = 0.16 - minY * scale",
      "fallbackCandidates": [
        [
          0,
          6.5
        ],
        [
          0,
          4.5
        ],
        [
          -1.5,
          5.8
        ],
        [
          1.5,
          5.8
        ],
        [
          0,
          2.5
        ],
        [
          -2.5,
          2.5
        ],
        [
          2.5,
          2.5
        ],
        [
          0,
          0
        ]
      ]
    }
  },
  "camera": {
    "followOffset": [
      0,
      4.6,
      8.6
    ],
    "targetHeightOffset": 1.25,
    "smoothingRate": 7.5,
    "initialPosition": [
      0,
      4.76,
      14.399999999999999
    ],
    "fov": 48,
    "near": 0.5,
    "far": 250,
    "dpr": [
      1,
      1.25
    ],
    "gl": {
      "antialias": true,
      "powerPreference": "default"
    }
  },
  "hotspot": {
    "id": "aditya-patil-plaza-marker",
    "profileId": "aditya-patil",
    "label": "Aditya Patil",
    "x": 0,
    "y": 0.16,
    "z": -5.2,
    "interactionRadius": 2,
    "interactionRadiusM": 2,
    "pointerDragThresholdPx": 8,
    "beaconBaseY": 1.08
  },
  "preloadAssetPaths": [
    "/assets/models/roads/road-end.glb",
    "/assets/models/roads/road-straight.glb",
    "/assets/models/roads/road-crossing.glb",
    "/assets/models/roads/road-intersection.glb",
    "/assets/models/roads/tile-low.glb",
    "/assets/models/roads/road-square.glb",
    "/assets/models/buildings/building-a.glb",
    "/assets/models/buildings/building-b.glb",
    "/assets/models/buildings/building-e.glb",
    "/assets/models/buildings/building-c.glb",
    "/assets/models/buildings/building-d.glb",
    "/assets/models/nature/tree_default.glb",
    "/assets/models/nature/tree_oak.glb",
    "/assets/models/nature/tree_simple.glb",
    "/assets/models/nature/plant_bush.glb",
    "/assets/models/props/light-curved.glb",
    "/assets/models/props/traffic-light.glb",
    "/assets/models/props/road-sign-street.glb",
    "/assets/models/props/dumpster.glb",
    "/assets/models/props/construction-barrier.glb",
    "/assets/models/character/Casual_Male.gltf"
  ],
  "uniqueStreetAssetPaths": [
    "/assets/models/roads/road-end.glb",
    "/assets/models/roads/road-straight.glb",
    "/assets/models/roads/road-crossing.glb",
    "/assets/models/roads/road-intersection.glb",
    "/assets/models/roads/tile-low.glb",
    "/assets/models/roads/road-square.glb",
    "/assets/models/buildings/building-a.glb",
    "/assets/models/buildings/building-b.glb",
    "/assets/models/buildings/building-e.glb",
    "/assets/models/buildings/building-c.glb",
    "/assets/models/buildings/building-d.glb",
    "/assets/models/nature/tree_default.glb",
    "/assets/models/nature/tree_oak.glb",
    "/assets/models/nature/tree_simple.glb",
    "/assets/models/nature/plant_bush.glb",
    "/assets/models/props/light-curved.glb",
    "/assets/models/props/traffic-light.glb",
    "/assets/models/props/road-sign-street.glb",
    "/assets/models/props/dumpster.glb",
    "/assets/models/props/construction-barrier.glb"
  ],
  "placements": [
    {
      "id": "road-end-west",
      "assetPath": "/assets/models/roads/road-end.glb",
      "category": "road",
      "position": [
        -16,
        0,
        0
      ],
      "rotationY": 1.5707963267948966,
      "scale": 8
    },
    {
      "id": "road-straight-west",
      "assetPath": "/assets/models/roads/road-straight.glb",
      "category": "road",
      "position": [
        -8,
        0,
        0
      ],
      "rotationY": 1.5707963267948966,
      "scale": 8
    },
    {
      "id": "road-crossing-center",
      "assetPath": "/assets/models/roads/road-crossing.glb",
      "category": "road",
      "position": [
        0,
        0,
        0
      ],
      "rotationY": 1.5707963267948966,
      "scale": 8
    },
    {
      "id": "road-intersection-east",
      "assetPath": "/assets/models/roads/road-intersection.glb",
      "category": "road",
      "position": [
        8,
        0,
        0
      ],
      "rotationY": -1.5707963267948966,
      "scale": 8
    },
    {
      "id": "road-end-east",
      "assetPath": "/assets/models/roads/road-end.glb",
      "category": "road",
      "position": [
        16,
        0,
        0
      ],
      "rotationY": -1.5707963267948966,
      "scale": 8
    },
    {
      "id": "road-side-stub-north",
      "assetPath": "/assets/models/roads/road-end.glb",
      "category": "road",
      "position": [
        8,
        0,
        -8
      ],
      "rotationY": 3.141592653589793,
      "scale": 8
    },
    {
      "id": "pavement-north--2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -16,
        0,
        -8
      ],
      "scale": 8
    },
    {
      "id": "pavement-north--1",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -8,
        0,
        -8
      ],
      "scale": 8
    },
    {
      "id": "pavement-north-0",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        0,
        0,
        -8
      ],
      "scale": 8
    },
    {
      "id": "pavement-north-2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        16,
        0,
        -8
      ],
      "scale": 8
    },
    {
      "id": "plot-north--2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -16,
        0,
        -16
      ],
      "scale": 8
    },
    {
      "id": "plot-north--1",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -8,
        0,
        -16
      ],
      "scale": 8
    },
    {
      "id": "plot-north-0",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        0,
        0,
        -16
      ],
      "scale": 8
    },
    {
      "id": "plot-north-1",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        8,
        0,
        -16
      ],
      "scale": 8
    },
    {
      "id": "plot-north-2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        16,
        0,
        -16
      ],
      "scale": 8
    },
    {
      "id": "pavement-south--2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -16,
        0,
        8
      ],
      "scale": 8
    },
    {
      "id": "pavement-south--1",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        -8,
        0,
        8
      ],
      "scale": 8
    },
    {
      "id": "pavement-south-0",
      "assetPath": "/assets/models/roads/road-square.glb",
      "category": "road",
      "position": [
        0,
        0,
        8
      ],
      "scale": 8
    },
    {
      "id": "pavement-south-1",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        8,
        0,
        8
      ],
      "scale": 8
    },
    {
      "id": "pavement-south-2",
      "assetPath": "/assets/models/roads/tile-low.glb",
      "category": "road",
      "position": [
        16,
        0,
        8
      ],
      "scale": 8
    },
    {
      "id": "building-a-west",
      "assetPath": "/assets/models/buildings/building-a.glb",
      "category": "building",
      "position": [
        -16,
        0.16,
        -10.5
      ],
      "rotationY": 0,
      "scale": 8
    },
    {
      "id": "building-b-midwest",
      "assetPath": "/assets/models/buildings/building-b.glb",
      "category": "building",
      "position": [
        -8,
        0.16,
        -10.5
      ],
      "rotationY": 0,
      "scale": 8
    },
    {
      "id": "building-e-center",
      "assetPath": "/assets/models/buildings/building-e.glb",
      "category": "building",
      "position": [
        1,
        0.16,
        -15.5
      ],
      "rotationY": 0,
      "scale": 8
    },
    {
      "id": "building-c-east",
      "assetPath": "/assets/models/buildings/building-c.glb",
      "category": "building",
      "position": [
        15.5,
        0.16,
        -10.5
      ],
      "rotationY": 0,
      "scale": 8
    },
    {
      "id": "building-d-southwest",
      "assetPath": "/assets/models/buildings/building-d.glb",
      "category": "building",
      "position": [
        -13.5,
        0.16,
        9.5
      ],
      "rotationY": 3.141592653589793,
      "scale": 8
    },
    {
      "id": "tree-default-nw",
      "assetPath": "/assets/models/nature/tree_default.glb",
      "category": "nature",
      "position": [
        -11.3,
        0.35,
        -6.3
      ],
      "scale": 3.8
    },
    {
      "id": "tree-oak-ne",
      "assetPath": "/assets/models/nature/tree_oak.glb",
      "category": "nature",
      "position": [
        12.8,
        0.37,
        -6.5
      ],
      "scale": 4.2
    },
    {
      "id": "tree-simple-se",
      "assetPath": "/assets/models/nature/tree_simple.glb",
      "category": "nature",
      "position": [
        11.5,
        0.34,
        7.5
      ],
      "scale": 3.6
    },
    {
      "id": "tree-default-sw",
      "assetPath": "/assets/models/nature/tree_default.glb",
      "category": "nature",
      "position": [
        -5.5,
        0.335,
        8.2
      ],
      "scale": 3.5
    },
    {
      "id": "bush-north-1",
      "assetPath": "/assets/models/nature/plant_bush.glb",
      "category": "nature",
      "position": [
        -3,
        0.32000000000000006,
        -6.2
      ],
      "scale": 3.2
    },
    {
      "id": "bush-south-1",
      "assetPath": "/assets/models/nature/plant_bush.glb",
      "category": "nature",
      "position": [
        3.6,
        0.32000000000000006,
        6.2
      ],
      "scale": 3.2
    },
    {
      "id": "lamp-north-west",
      "assetPath": "/assets/models/props/light-curved.glb",
      "category": "prop",
      "position": [
        -11.5,
        0.16,
        -4.6
      ],
      "rotationY": 3.141592653589793,
      "scale": 8
    },
    {
      "id": "lamp-north-east",
      "assetPath": "/assets/models/props/light-curved.glb",
      "category": "prop",
      "position": [
        3.2,
        0.16,
        -4.6
      ],
      "rotationY": 3.141592653589793,
      "scale": 8
    },
    {
      "id": "lamp-south-mid",
      "assetPath": "/assets/models/props/light-curved.glb",
      "category": "prop",
      "position": [
        -4.5,
        0.16,
        4.6
      ],
      "rotationY": 0,
      "scale": 8
    },
    {
      "id": "traffic-light-intersection",
      "assetPath": "/assets/models/props/traffic-light.glb",
      "category": "prop",
      "position": [
        4.2,
        0.16,
        4.5
      ],
      "rotationY": -1.5707963267948966,
      "scale": 8
    },
    {
      "id": "street-sign-intersection",
      "assetPath": "/assets/models/props/road-sign-street.glb",
      "category": "prop",
      "position": [
        12,
        0.16,
        4.5
      ],
      "rotationY": 3.141592653589793,
      "scale": 8
    },
    {
      "id": "dumpster-alley",
      "assetPath": "/assets/models/props/dumpster.glb",
      "category": "prop",
      "position": [
        -11,
        0.16,
        -13.2
      ],
      "rotationY": 1.5707963267948966,
      "scale": 5.5
    },
    {
      "id": "barrier-east-end",
      "assetPath": "/assets/models/props/construction-barrier.glb",
      "category": "prop",
      "position": [
        18.5,
        0.16,
        0
      ],
      "rotationY": 1.5707963267948966,
      "scale": 8
    }
  ],
  "assetLocalColliderSpecs": {
    "/assets/models/buildings/building-a.glb": {
      "centerX": 0,
      "centerZ": 0.05,
      "halfX": 0.4418,
      "halfZ": 0.42
    },
    "/assets/models/buildings/building-b.glb": {
      "centerX": 0.065,
      "centerZ": 0,
      "halfX": 0.42,
      "halfZ": 0.47
    },
    "/assets/models/buildings/building-c.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.4418,
      "halfZ": 0.545
    },
    "/assets/models/buildings/building-d.glb": {
      "centerX": 0,
      "centerZ": -0.01,
      "halfX": 0.42,
      "halfZ": 0.42
    },
    "/assets/models/buildings/building-e.glb": {
      "centerX": 0,
      "centerZ": 0.0139,
      "halfX": 0.82,
      "halfZ": 0.49
    },
    "/assets/models/props/light-curved.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.025,
      "halfZ": 0.025
    },
    "/assets/models/props/traffic-light.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.045,
      "halfZ": 0.045
    },
    "/assets/models/props/road-sign-street.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.025,
      "halfZ": 0.025
    },
    "/assets/models/props/dumpster.glb": {
      "centerX": 0.0075,
      "centerZ": 0,
      "halfX": 0.1375,
      "halfZ": 0.185
    },
    "/assets/models/props/construction-barrier.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.06775,
      "halfZ": 0.1125
    },
    "/assets/models/nature/tree_default.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.0688,
      "halfZ": 0.0688
    },
    "/assets/models/nature/tree_oak.glb": {
      "centerX": -0.0149,
      "centerZ": 0,
      "halfX": 0.1912,
      "halfZ": 0.187
    },
    "/assets/models/nature/tree_simple.glb": {
      "centerX": 0,
      "centerZ": 0,
      "halfX": 0.0405,
      "halfZ": 0.0405
    }
  },
  "derivedWorldColliders": [
    {
      "id": "building-a-west",
      "minX": -19.5344,
      "maxX": -12.4656,
      "minZ": -13.459999999999999,
      "maxZ": -6.74
    },
    {
      "id": "building-b-midwest",
      "minX": -10.84,
      "maxX": -4.120000000000001,
      "minZ": -14.26,
      "maxZ": -6.74
    },
    {
      "id": "building-e-center",
      "minX": -5.56,
      "maxX": 7.56,
      "minZ": -19.308799999999998,
      "maxZ": -11.4688
    },
    {
      "id": "building-c-east",
      "minX": 11.9656,
      "maxX": 19.0344,
      "minZ": -14.86,
      "maxZ": -6.14
    },
    {
      "id": "building-d-southwest",
      "minX": -16.86,
      "maxX": -10.14,
      "minZ": 6.22,
      "maxZ": 12.940000000000001
    },
    {
      "id": "tree-default-nw",
      "minX": -11.561440000000001,
      "maxX": -11.03856,
      "minZ": -6.56144,
      "maxZ": -6.0385599999999995
    },
    {
      "id": "tree-oak-ne",
      "minX": 11.93438,
      "maxX": 13.54046,
      "minZ": -7.2854,
      "maxZ": -5.7146
    },
    {
      "id": "tree-simple-se",
      "minX": 11.3542,
      "maxX": 11.6458,
      "minZ": 7.3542,
      "maxZ": 7.6458
    },
    {
      "id": "tree-default-sw",
      "minX": -5.7408,
      "maxX": -5.2592,
      "minZ": 7.959199999999999,
      "maxZ": 8.4408
    },
    {
      "id": "lamp-north-west",
      "minX": -11.7,
      "maxX": -11.3,
      "minZ": -4.8,
      "maxZ": -4.3999999999999995
    },
    {
      "id": "lamp-north-east",
      "minX": 3,
      "maxX": 3.4000000000000004,
      "minZ": -4.8,
      "maxZ": -4.3999999999999995
    },
    {
      "id": "lamp-south-mid",
      "minX": -4.7,
      "maxX": -4.3,
      "minZ": 4.3999999999999995,
      "maxZ": 4.8
    },
    {
      "id": "traffic-light-intersection",
      "minX": 3.8400000000000003,
      "maxX": 4.5600000000000005,
      "minZ": 4.14,
      "maxZ": 4.86
    },
    {
      "id": "street-sign-intersection",
      "minX": 11.8,
      "maxX": 12.2,
      "minZ": 4.3,
      "maxZ": 4.7
    },
    {
      "id": "dumpster-alley",
      "minX": -12.0175,
      "maxX": -9.9825,
      "minZ": -13.997499999999999,
      "maxZ": -12.485
    },
    {
      "id": "barrier-east-end",
      "minX": 17.6,
      "maxX": 19.4,
      "minZ": -0.542,
      "maxZ": 0.542
    }
  ]
} as const;
