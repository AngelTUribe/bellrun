const SPECIES = ['cat', 'bunny', 'bear', 'frog', 'fox', 'dog', 'cow', 'axolotl', 'human']
const SKIN_COLORS = ['#e9b982', '#d98f63', '#b86d4d', '#f2eadc', '#8fc8a6', '#e8a1ad', '#e99b72', '#91c8d1', '#c4c6d6']
const OUTFIT_COLORS = ['#5a9e91', '#1b222c', '#d4a955', '#a84258', '#d17936', '#4b536d', '#34a76e', '#e4e6ed']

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
  accessories: [
    ['suit', 'Brass-button suit'],
    ['hoodie', 'Market hoodie'],
    ['crown', 'Gold crown'],
    ['tophat', 'Top hat'],
    ['headband', 'Headband'],
    ['coffee', 'Coffee mug'],
  ],
}
