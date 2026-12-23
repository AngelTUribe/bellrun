const SPECIES = ['human', 'cat', 'frog', 'bear', 'bunny', 'dog']
const SKIN_COLORS = ['#f0bd83', '#d98f63', '#b86d4d', '#f3d9ae', '#a8d59a', '#d9a8d6', '#9ec8df', '#c4c6d6']
const OUTFIT_COLORS = ['#3b5f9a', '#634a87', '#258058', '#a84258', '#d17936', '#4b536d', '#d2a937', '#e4e6ed']

export const DEFAULT_AVATAR = {
  species: 'cat',
  skinColor: SKIN_COLORS[0],
  eyes: 'cute',
  outfit: 'suit',
  outfitColor: OUTFIT_COLORS[0],
  hairStyle: 'short',
}

export const AVATAR_OPTIONS = {
  species: SPECIES,
  skinColors: SKIN_COLORS,
  outfitColors: OUTFIT_COLORS,
  hairStyles: ['short', 'curly', 'long', 'ponytail'],
}
