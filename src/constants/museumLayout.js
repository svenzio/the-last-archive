// Source de vérité géométrique unique pour la Grande Nef du Musée (26 m × 34 m × 11 m),
// le portail non-euclidien continu (ΔZ = +34 m), la Salle 2 / Sanctuaire, les collisions et l'extérieur.

export const GALLERY_WIDTH = 26
export const GALLERY_LENGTH = 34
export const GALLERY_HEIGHT = 11
export const HALF_WIDTH = GALLERY_WIDTH / 2 // 13
export const HALF_LENGTH = GALLERY_LENGTH / 2 // 17
export const WALL_THICKNESS = 0.5

// Grande verrière centrale (style Grand Palais 2006 / Coupole Géodésique 2046)
export const SKYLIGHT_WIDTH = 14.4
export const SKYLIGHT_LENGTH = 22.0
export const CEILING_MARGIN_X = (GALLERY_WIDTH - SKYLIGHT_WIDTH) / 2 // 5.8
export const CEILING_MARGIN_Z = (GALLERY_LENGTH - SKYLIGHT_LENGTH) / 2 // 6.0

// Grande Arche Nord (Portail direct continu vers l'autre musée / Salle 2 en Mode Histoire)
export const PORTAL_WIDTH = 5.0
export const PORTAL_HEIGHT = 5.4
export const PORTAL_HALF_W = PORTAL_WIDTH / 2 // 2.5
export const NORTH_SIDE_WIDTH = (GALLERY_WIDTH - PORTAL_WIDTH) / 2 // 10.5
export const NORTH_WALL_Z = -HALF_LENGTH // -17
export const PORTAL_CROSS_Z = -HALF_LENGTH - 0.35 // -17.35 -> recalage atomique +34.0 m -> +16.65
export const ADJACENT_Z_OFFSET = -GALLERY_LENGTH // -34

// Grande Colonnade de Sortie Sud vers l'Esplanade Extérieure
export const SOUTH_WALL_Z = HALF_LENGTH // +17
export const SOUTH_EXIT_WIDTH = 6.8
export const SOUTH_EXIT_HEIGHT = 5.6
export const SOUTH_EXIT_HALF_W = SOUTH_EXIT_WIDTH / 2 // 3.4
export const SOUTH_SIDE_WIDTH = (GALLERY_WIDTH - SOUTH_EXIT_WIDTH) / 2 // 9.6
export const EXTERIOR_Z_SHIFT = HALF_LENGTH - 10 // +7.0 (décale proprement l'esplanade pour raccorder z = +17)
export const EXTERIOR_CULL_Z = HALF_LENGTH + 0.05 // 17.05
export const EXTERIOR_AMBIENCE_Z = HALF_LENGTH + 3.0 // 20.0

// Point d'apparition & recentrage du joueur face à la grande nef
export const PLAYER_SPAWN_X = 0
export const PLAYER_SPAWN_Y = 1.15
export const PLAYER_SPAWN_EYE_Y = 1.65
export const PLAYER_SPAWN_Z = 14.2

// Bornes anti-chute / sécurité physique (couvre Salle 2 + Nef + Grande Esplanade)
export const WORLD_MAX_ABS_X = 30
export const WORLD_MAX_Z = 53
export const WORLD_MIN_Z = -40

// Salle 2 / Sanctuaire (Mode Histoire uniquement avant fin : z = -17..-35, Trou Noir à z = -28)
export const SANCTUARY_WIDTH = 16
export const SANCTUARY_DEPTH = 18
export const SANCTUARY_HEIGHT = 7.2
export const SANCTUARY_CENTER_Z = -HALF_LENGTH - SANCTUARY_DEPTH / 2 // -26
export const SANCTUARY_SOUTH_SIDE_W = (SANCTUARY_WIDTH - PORTAL_WIDTH) / 2 // 5.5
export const BLACK_HOLE_Z = -28
export const MONOLITH_Z = -31.2
export const COLLAPSE_TRIGGER_Z = -22.5
export const COLLAPSE_FORCE_POS = [0, 1.65, -24.5]
export const COLLAPSE_LOOK_AT = [0, 2.4, BLACK_HOLE_Z]
export const SANCTUARY_ENTER_POS = [0, 1.15, -19.5]
export const SANCTUARY_EXIT_POS = [0, 1.15, -14.2]

// Positions des Monuments Majeurs (partagés entre le musée actif et AdjacentMuseumWing, zéro chevauchement)
export const CENTER_MONUMENT_POS = [0, 0, 0]
export const WEST_ALCOVE_MONUMENT_POS = [-10.6, 0, -6.8]
export const EAST_ALCOVE_MONUMENT_POS = [10.6, 0, -6.8]
export const ARCH_FLANK_MONUMENT_POSITIONS = [
  [-4.6, 0, -14.8],
  [4.6, 0, -14.8],
  [-4.6, 0, 14.8],
  [4.6, 0, 14.8],
]
