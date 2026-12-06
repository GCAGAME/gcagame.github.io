# Vehicle art

The five close vehicle models and their distant counterparts derive from the following version 1 glTF assets by tevy. The source catalog distributes these assets under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

| GCA vehicle | Source model | Close triangles | Distant triangles |
| --- | --- | ---: | ---: |
| Meridian S4 | [Family Sedan](https://tevy.dev/models/family-sedan) | 27,316 | 1,299 |
| Boreal Touring | [SUV](https://tevy.dev/models/suv) | 9,322 | 763 |
| Veloce GT | [Supercar](https://tevy.dev/models/supercar) | 23,145 | 1,300 |
| Range C150 | [Pickup Truck](https://tevy.dev/models/pickup-truck) | 10,027 | 819 |
| Ridgeway 4×4 | [Offroad 4×4](https://tevy.dev/models/offroad-4x4) | 20,120 | 1,297 |

The source GLBs were decoded, reoriented, fitted to the existing vehicle dimensions, simplified and batched for the offline game. Wheel pivots, the three modeled driver-door hinges and available steering-column pivots follow the source hierarchy. Material colors, roughness and metalness derive from the source materials. Small texture and occlusion details are sampled into vertex colors for the batched fleet. The expedition 4×4 retains its body color, normal and roughness atlases. Paint masks, working light responses and graphite wheel finishes were adapted for gameplay.

## Motorcycle

The Kestrel 650 uses [2009 Kawasaki Ninja 250R Low Poly](https://sketchfab.com/3d-models/865feab0105442f3b7aca78f663b6c79) by [stereokens10](https://sketchfab.com/stereokens10), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The input was the [LAN Race game-ready conversion](https://github.com/kmvishn/lan-race/tree/main/static/models/vehicles). GCA aligns the model to its wheelbase, refines curved surfaces, separates the steering and rolling assemblies, and supplies a distant mesh, new finishes, instruments, lamps and graphics.
