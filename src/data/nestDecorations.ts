export interface NestDecoration {
  id: string;
  accent: string;
  secondary: string;
  icon: 'moss' | 'beads' | 'fern' | 'feather' | 'lantern' | 'blossom';
}

export const NEST_DECORATIONS: readonly NestDecoration[] = [
  { id: 'moss_rim', accent: '#5D8A58', secondary: '#A5C99A', icon: 'moss' },
  { id: 'glass_beads', accent: '#4C93B0', secondary: '#B6DFEE', icon: 'beads' },
  { id: 'woodland_fern', accent: '#3F784E', secondary: '#8EC18E', icon: 'fern' },
  { id: 'feather_wreath', accent: '#C48B45', secondary: '#F0D3A0', icon: 'feather' },
  { id: 'warm_lantern', accent: '#D88D2A', secondary: '#FCE29B', icon: 'lantern' },
  { id: 'meadow_blossom', accent: '#C86D84', secondary: '#F4C6D2', icon: 'blossom' },
] as const;

export const NEST_DECORATION_IDS: readonly string[] = NEST_DECORATIONS.map((d) => d.id);

export function getNestDecoration(id: string): NestDecoration | null {
  return NEST_DECORATIONS.find((d) => d.id === id) ?? null;
}
