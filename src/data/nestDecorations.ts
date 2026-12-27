export interface NestDecoration {
  id: string;
  accent: string;
  secondary: string;
  icon: 'moss' | 'beads' | 'fern' | 'feather' | 'lantern' | 'blossom';
}

/** One for each species, so every first rearing ends with a choice. */
export const NEST_DECORATIONS: readonly NestDecoration[] = [
  { id: 'moss_rim', accent: '#5D8A58', secondary: '#A5C99A', icon: 'moss' },
  { id: 'glass_beads', accent: '#4C93B0', secondary: '#B6DFEE', icon: 'beads' },
  { id: 'woodland_fern', accent: '#3F784E', secondary: '#8EC18E', icon: 'fern' },
  { id: 'feather_wreath', accent: '#C48B45', secondary: '#F0D3A0', icon: 'feather' },
  { id: 'warm_lantern', accent: '#D88D2A', secondary: '#FCE29B', icon: 'lantern' },
  { id: 'meadow_blossom', accent: '#C86D84', secondary: '#F4C6D2', icon: 'blossom' },
  { id: 'river_pebbles', accent: '#7E8C93', secondary: '#CBD5D8', icon: 'beads' },
  { id: 'sea_glass', accent: '#5BA79B', secondary: '#C3E6DE', icon: 'beads' },
  { id: 'amber_drops', accent: '#C9872B', secondary: '#F3D08F', icon: 'beads' },
  { id: 'shell_garland', accent: '#C98F7A', secondary: '#F5DDD0', icon: 'beads' },
  { id: 'birch_bark', accent: '#8C7B68', secondary: '#E6DDCF', icon: 'moss' },
  { id: 'heather', accent: '#8E6AA0', secondary: '#DCC8E4', icon: 'blossom' },
  { id: 'lavender', accent: '#7A78B8', secondary: '#D3D2EE', icon: 'blossom' },
  { id: 'sunflower', accent: '#D9A021', secondary: '#FBE6A2', icon: 'blossom' },
  { id: 'ivy', accent: '#4B7A4A', secondary: '#B4D3A6', icon: 'fern' },
  { id: 'reed_braid', accent: '#9A8A4E', secondary: '#E3DBB0', icon: 'fern' },
  { id: 'pine_cones', accent: '#86603F', secondary: '#DCC3A6', icon: 'moss' },
  { id: 'down_cushion', accent: '#A9A093', secondary: '#F1ECE2', icon: 'feather' },
  { id: 'firefly_jar', accent: '#A8A52C', secondary: '#EEF0A8', icon: 'lantern' },
  { id: 'moon_lamp', accent: '#6F86AD', secondary: '#D5DFF0', icon: 'lantern' },
] as const;

export const NEST_DECORATION_IDS: readonly string[] = NEST_DECORATIONS.map((d) => d.id);

export function getNestDecoration(id: string): NestDecoration | null {
  return NEST_DECORATIONS.find((d) => d.id === id) ?? null;
}
