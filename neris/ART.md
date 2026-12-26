# Title illustration

Generated with the built-in ImageGen tool and encoded as WebP in [public/neris.webp](public/neris.webp). The live 3D game uses procedural meshes and shaders. The title artwork is only displayed in menus.

## Prompt

Use case: stylized-concept. Asset: full-bleed 16:9 ultra-wide landscape title screen art for an original atmospheric deep sea adventure game, 2560x1440. PURE ILLUSTRATION ONLY, NO TEXT. Masterful painterly sci-fi environment key art, sophisticated graphic contours, beautiful sense of awe and monumental scale. Deep underwater in an extraterrestrial ocean. On the RIGHT two thirds a COLOSSAL graceful mysterious alien whale-like leviathan with sweeping manta wings, dark midnight-blue hide, constellations of glowing turquoise spots, delicate flowing bioluminescent fin veils and long trailing neon blue tendrils sweeps diagonally down from top right. Close, awe-inspiring, its powerful head, intelligent small glowing golden eye and majestic silhouette clearly defined, nose near image center facing down-left. It looks toward a tiny but crisply detailed bright saffron-yellow and charcoal futuristic deep-sea exploration submarine (sub about 9% of image width) seen in rear three-quarter view around 56% x and 65% y, luminous cyan thrusters, warm searchlight beam aimed up and to the right. Make the yellow sub very readable in silhouette against the bright blue water. Beyond it in the valley a mysterious circular ancient gateway ring of light far in the distance near bottom right, beneath the whale. Small schools of fish in the light. Layered deep ocean canyons, rich dark foreground rock ledges and elegant sparse glowing vermilion, peach, magenta sea fans along the lower corners. Brilliant turquoise caustic sunbeams pour down from water surface at upper center, luminous cerulean blue water in center-right grading into inky navy teal shadows. Cinematic chiaroscuro, darks retain detail, dreamlike, refined illustrative digital painting with expressive brushwork and very clear silhouettes. Crucial composition: left 40% of image a quiet LOW CONTRAST dark blue open water area, dimly visible distant cliffs and floating plankton specks, continuous with the rest of the painting. Main subjects on the right. No titles, no letters, no type, no interface, no borders, no logos, no people.

## In-game materials

The sub, instruments, gates, animals, plants, rock formations, sites and tunnels are built in 3D. The renderer uses local 1024 × 1024 WebP copies of the diffuse and OpenGL normal maps from these [Poly Haven CC0 assets](https://polyhaven.com/license).

| Texture | Use |
| --- | --- |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Cliffs, overhangs, crystal inclusions and volcanic chimneys |
| [Coast Sand Rocks 02](https://polyhaven.com/a/coast_sand_rocks_02) | Coarse sediment, intertidal stone and mossy rubble |
| [Sand 01](https://polyhaven.com/a/sand_01) | Fine sediment with simulated ripple relief |
| [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | Wear and pitting on pressure hulls, metal fittings and ring bearings |

The material files live in [public/materials](public/materials). Color maps use sRGB. Normal maps use linear sampling. The game fetches these files from its own static build on the first dive and reuses them as the player crosses basins.
