import { useState } from 'react'
import { DEFAULT_AVATAR } from '../utils/avatar.js'

const BASE_PATH = `${import.meta.env.BASE_URL}assets/characters/`
const OUTLINE = '#342b2c'
const SKIN_DEFAULT = '#e9b982'

const SPECIES_SHAPES = {
  cat: {
    ears: <><path d="M7 14 7 5 14 10 18 10 25 5 25 14" /><path d="M9 11 9 8 13 11M20 11 23 8 23 11" fill="#dfa0a0" stroke="none" /></>,
    head: 'M7 12 11 9 21 9 25 13 24 21 20 25 12 25 8 21Z',
  },
  bunny: {
    ears: <><path d="M10 12 8 2 13 1 15 12M18 12 20 1 25 2 22 13" /><path d="M10 9 9 3 11 3 13 10M19 10 21 3 23 3 21 10" fill="#dfa0a0" stroke="none" /></>,
    head: 'M8 13 11 10 21 10 24 13 24 21 20 25 12 25 8 21Z',
  },
  bear: {
    ears: <><path d="M8 13V8L12 5 16 9H18L22 5 26 8V14" /><path d="M10 9h3v3h-3zm10 0h3v3h-3z" fill="#c98d76" stroke="none" /></>,
    head: 'M7 13 11 9 21 9 25 13 24 21 20 25 12 25 8 21Z',
  },
  frog: {
    ears: <><path d="M7 15V8L10 5 15 7 17 10 20 7 25 5 28 8V15" /><path d="M9 8h4v4H9zm10 0h4v4h-4z" fill="#f7f0d9" stroke="none" /></>,
    head: 'M6 14 10 10 22 10 26 14 25 21 21 25 11 25 7 21Z',
  },
  fox: {
    ears: <><path d="M7 15 5 4 14 10 18 10 27 4 25 15" /><path d="M8 11 7 7 12 10m10 0 5-3-1 4" fill="#f5ead7" stroke="none" /></>,
    head: 'M8 12 12 9 20 9 24 12 25 20 21 25 11 25 7 20Z',
  },
  dog: {
    ears: <><path d="M8 11 5 7 4 17 8 21M24 11 27 7 28 17 24 21" /><path d="M5 10 7 11 8 18 6 17m21-7-2 1-1 7 2-1" fill="#b57c60" stroke="none" /></>,
    head: 'M8 12 11 9 21 9 24 12 24 21 20 25 12 25 8 21Z',
  },
  cow: {
    ears: <><path d="M8 12 4 8 7 15M24 12 28 8 25 15M11 10 10 5 14 8M21 10 22 5 18 8" /><path d="M7 10h3v3H7zm15 0h3v3h-3z" fill="#f6f0df" stroke="none" /></>,
    head: 'M8 12 11 9 21 9 24 12 24 20 21 25 11 25 8 20Z',
  },
  axolotl: {
    ears: <><path d="M8 13 4 7 3 13 7 18M24 13 28 7 29 13 25 18M8 12 5 5 10 9M24 12 27 5 22 9" /><path d="M5 9h2v5H5zm20 0h2v5h-2zM8 8h2v5H8zm14 0h2v5h-2z" fill="#df8f9e" stroke="none" /></>,
    head: 'M7 13 11 9 21 9 25 13 24 21 20 25 12 25 8 21Z',
  },
  human: {
    ears: <><path d="M8 15V8L12 5H20L24 8V15" /></>,
    head: 'M8 12 11 9 21 9 24 12 24 21 20 25 12 25 8 21Z',
  },
}

function BaseFallback({ species, skinColor, hairStyle }) {
  const shape = SPECIES_SHAPES[species] || SPECIES_SHAPES.cat
  const isHuman = species === 'human'
  const hair = {
    short: 'M8 13 8 9 12 6 21 6 24 10 24 14 21 11 12 11 10 14Z',
    curly: 'M8 13 7 9 10 8 10 5 14 6 16 4 19 6 22 5 24 9 24 14 21 11 12 11 10 14Z',
    long: 'M8 13 8 9 12 6 21 6 24 10 24 27 21 27 21 11 12 11 11 27 8 27Z',
    ponytail: 'M8 13 8 9 12 6 21 6 24 10 24 14 21 11 12 11 10 14Z',
  }[hairStyle] || 'M8 13 8 9 12 6 21 6 24 10 24 14 21 11 12 11 10 14Z'

  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      {shape.ears && (
        <g fill={skinColor} stroke={OUTLINE} strokeWidth="1.5" shapeRendering="crispEdges">
          {shape.ears}
        </g>
      )}
      <path d="M10 23h12l3 8H7z" fill="#547e77" stroke={OUTLINE} strokeWidth="1.5" />
      <path d="M12 24h8v7h-8z" fill="#e8dfc8" />
      <path d="M15 24h2v3h-2z" fill="#c66d62" />
      <path d={shape.head} fill={skinColor || SKIN_DEFAULT} stroke={OUTLINE} strokeWidth="1.5" />
      <path d="M9 12h2v8H9zm12 10h2v-7h-2z" fill="#8f584d" opacity=".16" />
      {isHuman && <path d={hair} fill="#62453b" stroke={OUTLINE} strokeWidth="1.2" />}
      {species === 'cat' && <path d="M5 18h3m-3 2h3m16-2h3m-3 2h3" stroke={OUTLINE} strokeWidth=".8" />}
      {species === 'cow' && <><path d="M11 12h3v4h-3zm8 5h3v3h-3z" fill="#695653" /><path d="M13 21h6v3h-6z" fill="#f2e8d8" stroke="#b8897b" strokeWidth=".6" /></>}
      {species === 'fox' && <path d="M8 19h4v3H8zm12 0h4v3h-4z" fill="#f4ead9" />}
      {species === 'axolotl' && <path d="M2 14h4v2H2zm24 0h4v2h-4z" fill="#e99cab" />}
    </svg>
  )
}

function OutfitFallback({ outfit, outfitColor }) {
  const isHoodie = outfit === 'hoodie'
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      {isHoodie
        ? <><path d="M10 23h12l4 8H6z" fill={outfitColor} stroke={OUTLINE} strokeWidth="1.5" /><path d="M12 24q4 4 8 0v3q-4 4-8 0z" fill="#3d4949" /><path d="M15 27h2v3h-2z" fill="#e5d7be" /></>
        : <><path d="M10 23h12l4 8H6z" fill={outfitColor} stroke={OUTLINE} strokeWidth="1.5" /><path d="M13 24h6l-2 3 2 4h-6l2-4z" fill="#f4eddd" /><path d="M15 24h2v2h-2z" fill="#bf665f" /></>}
      <path d="M9 29h4v2H9zm10 0h4v2h-4z" fill="#283b3d" />
    </svg>
  )
}

function ExpressionFallback({ expression }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      {expression === 'ecstatic' && (
        <g fill="#fff3be">
          <path d="M11 13h2v2h2v2h-2v2h-2v-2H9v-2h2zm10 0h2v2h2v2h-2v2h-2v-2h-2v-2h2z" />
          <path d="M13 14h1v1h-1zm8 0h1v1h-1z" fill="#db9d45" />
        </g>
      )}
      {expression === 'happy' && <path d="M10 17v-2h2v2h2v2h4v-2h2v-2h2v2h-2v2h-2v2h-4v-2h-2v-2z" fill={OUTLINE} />}
      {(expression === 'neutral' || expression === 'worried' || expression === 'sad') && (
        <g fill={OUTLINE}>
          <path d={expression === 'sad' ? 'M10 15h3v2h-3zm9 0h3v2h-3z' : 'M10 14h3v3h-3zm9 0h3v3h-3z'} />
          <path d={expression === 'worried' || expression === 'sad' ? 'M12 22v-2h2v-2h4v2h2v2z' : 'M13 20h6v2h-6z'} />
        </g>
      )}
      {expression !== 'ecstatic' && expression !== 'worried' && expression !== 'sad' && (
        <path d="M9 18h3v2h-3zm11 0h3v2h-3z" fill="#e89096" opacity=".8" />
      )}
      {expression === 'worried' && <path d="M24 8h3v3h-2v3h-2v-3h1z" fill="#75bdc5" />}
      {expression === 'sad' && <path d="M20 17h2v4h-2z" fill="#75bdc5" />}
    </svg>
  )
}

function AccessoryFallback({ outfit }) {
  if (outfit === 'crown') {
    return <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges"><path d="M9 10 8 5l4 3 4-5 4 5 4-3-1 5z" fill="#e7b84f" stroke={OUTLINE} strokeWidth="1.5" /><path d="M10 9h12v3H10z" fill="#c28c38" /></svg>
  }
  if (outfit === 'tophat') {
    return <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges"><path d="M11 4h10l1 7H10zM8 10h16v3H8z" fill="#263137" stroke={OUTLINE} strokeWidth="1.4" /><path d="M11 9h10v2H11z" fill="#bd665f" /></svg>
  }
  if (outfit === 'headband') {
    return <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges"><path d="M8 10h16v3H8z" fill="#bf776c" stroke={OUTLINE} strokeWidth="1" /><path d="M22 10h3v3h-3z" fill="#e7b84f" /></svg>
  }
  if (outfit === 'coffee') {
    return <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges"><path d="M23 22h5v7h-5zM28 24h2v3h-2z" fill="#f2eadc" stroke={OUTLINE} strokeWidth="1" /><path d="M24 24h4v2h-4z" fill="#a6654c" /></svg>
  }
  return null
}

function SpriteLayer({ src, children, className = '' }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <span className={`character-avatar-layer ${className}`}>
      {!loaded && children}
      {!failed && <img src={src} alt="" aria-hidden="true" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} draggable="false" />}
    </span>
  )
}

export default function CharacterAvatar({
  avatarConfig = DEFAULT_AVATAR,
  expression = 'neutral',
  size = 48,
  className = '',
  decorative = false,
}) {
  const config = { ...DEFAULT_AVATAR, ...avatarConfig }
  const species = SPECIES_SHAPES[config.species] ? config.species : 'cat'
  const mood = ['ecstatic', 'happy', 'neutral', 'worried', 'sad'].includes(expression) ? expression : 'neutral'
  const bodyOutfit = ['hoodie'].includes(config.outfit) ? config.outfit : 'suit'
  const accessory = ['crown', 'tophat', 'headband', 'coffee'].includes(config.outfit) ? config.outfit : ''

  return (
    <span
      className={`character-avatar ${className}`}
      style={{ width: size, height: size }}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `${species} character, ${mood}`}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <SpriteLayer key={`${BASE_PATH}bases/${species}.png`} src={`${BASE_PATH}bases/${species}.png`} className="avatar-base">
        <BaseFallback species={species} skinColor={config.skinColor || SKIN_DEFAULT} hairStyle={config.hairStyle} />
      </SpriteLayer>
      <SpriteLayer key={`${BASE_PATH}outfits/${bodyOutfit}.png`} src={`${BASE_PATH}outfits/${bodyOutfit}.png`} className="avatar-outfit">
        <OutfitFallback outfit={bodyOutfit} outfitColor={config.outfitColor} />
      </SpriteLayer>
      <SpriteLayer key={`${BASE_PATH}expressions/${mood}.png`} src={`${BASE_PATH}expressions/${mood}.png`} className="avatar-expression">
        <ExpressionFallback expression={mood} />
      </SpriteLayer>
      {accessory && (
        <SpriteLayer key={`${BASE_PATH}hats/${accessory}.png`} src={`${BASE_PATH}hats/${accessory}.png`} className="avatar-accessory">
          <AccessoryFallback outfit={accessory} />
        </SpriteLayer>
      )}
    </span>
  )
}
