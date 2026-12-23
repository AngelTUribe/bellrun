import { DEFAULT_AVATAR } from '../utils/avatar.js'

const OUTLINE = '#14121d'
const HAIR = '#51352e'

export default function PixelAvatar({ avatarConfig = DEFAULT_AVATAR, size = 48, className = '' }) {
  const config = { ...DEFAULT_AVATAR, ...avatarConfig }
  const eyes = config.eyes === 'classic' ? 'cute' : config.eyes
  const skin = config.skinColor
  const clothes = config.outfitColor
  const animalEars = {
    cat: <><path d="M4 10V3h5l3 5m0 0 3-5h5v7" fill={skin} stroke={OUTLINE} strokeWidth="1.5" /><path d="M6 8V5h2l2 3m7 0 2-3h2v3" fill="#e58d9a" /></>,
    bunny: <><path d="M7 9 6 1h4l2 8m2 0 2-8h4l-1 8" fill={skin} stroke={OUTLINE} strokeWidth="1.5" /><path d="M8 7 8 3h1l1 4m5 0 1-4h1v4" fill="#e58d9a" /></>,
    frog: <><path d="M4 10V5h6v5m4 0V5h6v5" fill={skin} stroke={OUTLINE} strokeWidth="1.5" /><path d="M6 7h2m8 0h2" stroke="#f8efc9" strokeWidth="1" /></>,
    bear: <><path d="M5 9V5h5v5m4 0V5h5v4" fill={skin} stroke={OUTLINE} strokeWidth="1.5" /><path d="M7 7h1m8 0h1" stroke="#e58d9a" strokeWidth="1.5" /></>,
    dog: <><path d="M5 8 2 5l1-3 5 2 3 5m2 0 3-5 5-2 1 3-3 3" fill={skin} stroke={OUTLINE} strokeWidth="1.5" /><path d="m4 5 3-1m11 1-3-1" stroke="#93634f" strokeWidth="1" /></>,
  }
  const headShapes = {
    human: 'M6 7 8 5h8l2 2v7l-2 3H8l-2-3z',
    cat: 'M5 8h14v6l-2 3H7l-2-3z',
    bunny: 'M6 8h12v6l-2 3H8l-2-3z',
    frog: 'M4 8h16v6l-2 3H6l-2-3z',
    bear: 'M5 8h14v6l-2 3H7l-2-3z',
    dog: 'M6 8h12v6l-2 3H8l-2-3z',
  }
  const hairShapes = {
    short: 'M6 8V5l3-2h7l2 3v3h-2V7H9v2z',
    curly: 'M6 8V5h2V3h3v2h2V3h3v2h2v4h-2V7H8v2z',
    long: 'M6 8V5l3-2h7l2 3v12h-2V7H8v11H6z',
    ponytail: 'M6 8V5l3-2h7l2 3v3h-2V7H9v2zm11-2h3v6h-3z',
  }
  const eyeShapes = {
    cute: <><path d="M8 10h2v2H8zm6 0h2v2h-2z" fill={OUTLINE} /><path d="M8 10h1v1H8zm6 0h1v1h-1z" fill="#fff7dc" /></>,
    happy: <path d="m7 11 2-2 2 2m2 0 2-2 2 2" fill="none" stroke={OUTLINE} strokeWidth="1.5" />,
    shades: <><path d="M6 9h6v4H6zm7 0h6v4h-6zM12 10h1" fill="#252436" stroke={OUTLINE} strokeWidth="1" /><path d="M7 10h3" stroke="#8495a7" strokeWidth="1" /></>,
    sparkle: <><path d="M9 9v4m-2-2h4m5-2v4m-2-2h4" stroke="#fff1a8" strokeWidth="1.5" /><path d="M8 9h2m5 0h2" stroke="#fff" strokeWidth=".75" /></>,
    sleepy: <path d="M7 11h4m2 0h4" stroke={OUTLINE} strokeWidth="1.5" />,
  }
  const faceFeature = config.species === 'frog'
    ? <path d="M10 14h4m-3 1h2" stroke="#31594b" strokeWidth="1" />
    : config.species === 'bear' || config.species === 'dog'
      ? <><path d="M9 13h6v3H9z" fill="#f3d9ae" stroke="#906b55" strokeWidth=".6" /><path d="M11 13h2v1h-2z" fill={OUTLINE} /><path d="M12 15v1" stroke="#755145" strokeWidth=".7" /></>
      : <path d="M10 14h1m1 1 1-1 1 1" fill="none" stroke="#754c45" strokeWidth=".8" />
  const cheekMarks = config.species === 'frog' ? null : <><path d="M6 13h2v1H6zm10 0h2v1h-2z" fill="#e88e91" opacity=".8" /></>
  const accessory = {
    crown: <><path d="M7 5 6 1l4 2 2-3 2 3 4-2-1 4z" fill="#ffd166" stroke={OUTLINE} strokeWidth="1" /><path d="M7 4h11v2H7z" fill="#d99d2f" stroke={OUTLINE} strokeWidth=".6" /></>,
    tophat: <><path d="M8 5 9 0h6l1 5zM6 5h13v2H6z" fill="#262438" stroke={OUTLINE} strokeWidth="1" /><path d="M8 4h9v1H8z" fill="#e85b68" /></>,
    headband: <><path d="M5 7q7-5 14 0v2q-7-4-14 0z" fill="#e85b68" stroke={OUTLINE} strokeWidth=".8" /><path d="M17 7h3v3h-3z" fill="#ffd166" stroke={OUTLINE} strokeWidth=".5" /></>,
    coffee: <><path d="M18 15h4v6h-4zM22 16h1v3h-1z" fill="#f4efd9" stroke={OUTLINE} strokeWidth=".8" /><path d="M18 17h4v1h-4z" fill="#a85d43" /><path d="M19 14v-2m2 2v-2" stroke="#f4d99b" strokeWidth=".8" /></>,
  }
  const isAnimal = config.species !== 'human'
  const hairStyle = config.hairStyle || 'short'

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={`${config.species} pixel character`}
      shapeRendering="crispEdges"
      xmlns="http://www.w3.org/2000/svg"
    >
      {isAnimal && animalEars[config.species]}
      <path d={headShapes[config.species] || headShapes.cat} fill={skin} stroke={OUTLINE} strokeWidth="1.5" />
      <path d="M6 8h1v5H6zm11 7h1v-5h-1z" fill="#000" opacity=".12" />
      {config.species === 'human' && <path d={hairShapes[hairStyle] || hairShapes.short} fill={HAIR} stroke={OUTLINE} strokeWidth="1" />}
      {eyes === 'sparkle' && eyeShapes.sparkle}
      {eyes !== 'sparkle' && (eyeShapes[eyes] || eyeShapes.cute)}
      {cheekMarks}
      {faceFeature}
      {config.species === 'cat' && <path d="M4 13h2m-2 2h2m12-2h2m-2 2h2" stroke={OUTLINE} strokeWidth=".6" />}
      <path d="M6 17h12v5H6z" fill={clothes} stroke={OUTLINE} strokeWidth="1.2" />
      <path d="M7 18h2v3H7z" fill="#fff" opacity=".12" />
      <path d="M6 21h12v1H6z" fill="#000" opacity=".18" />
      {config.outfit === 'suit' && <><path d="M9 17h6v5H9z" fill="#f0eadc" /><path d="m11 17 1 2 1-2-1 4z" fill="#e85b68" stroke={OUTLINE} strokeWidth=".4" /><path d="M6 17 8 19 9 17m6 0 1 2 2-2" fill="none" stroke={OUTLINE} strokeWidth=".8" /></>}
      {config.outfit === 'hoodie' && <><path d="M9 17q3 4 6 0v2q-3 4-6 0z" fill="#000" opacity=".18" /><path d="M11 20h2m-1-1v2" stroke="#e4d7c2" strokeWidth=".6" /></>}
      {['crown', 'tophat', 'headband'].includes(config.outfit) && accessory[config.outfit]}
      {config.outfit === 'coffee' && accessory.coffee}
      <path d="M8 22h3m2 0h3" stroke={OUTLINE} strokeWidth="1" />
    </svg>
  )
}
