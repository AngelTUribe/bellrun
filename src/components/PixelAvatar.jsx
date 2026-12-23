import { DEFAULT_AVATAR } from '../utils/avatar.js'

export default function PixelAvatar({ avatarConfig = DEFAULT_AVATAR, size = 48, className = '' }) {
  const config = { ...DEFAULT_AVATAR, ...avatarConfig }
  const isAnimal = config.species !== 'human'
  const ears = {
    cat: <><path d="M7 15V5l8 6M25 11l8-6v10" fill={config.skinColor} /><path d="M10 11V8l3 3m14 0 3-3v3" fill="#e58d9a" /></>,
    frog: <><path d="M7 12V5h8v8m10 0V5h8v7" fill={config.skinColor} /><path d="M10 8h2m14 0h2" stroke="#f4efd9" strokeWidth="2" /></>,
    bear: <><path d="M7 12V6h8v7m10 0V6h8v6" fill={config.skinColor} /><path d="M10 9h2m14 0h2" stroke="#e58d9a" strokeWidth="2" /></>,
    bunny: <><path d="M10 13V2h6v12m6-1V2h6v12" fill={config.skinColor} /><path d="M12 5h2m10 0h2" stroke="#e58d9a" strokeWidth="2" /></>,
    dog: <><path d="M7 13 4 7l7-3 5 8m9 0 5-8 7 3-3 6" fill={config.skinColor} /><path d="m7 8 4-2m18 2-4-2" stroke="#986650" strokeWidth="2" /></>,
  }
  const eyeShapes = {
    classic: <><path d="M11 18v2m11-2v2" stroke="#21243b" strokeWidth="2" /></>,
    happy: <><path d="m10 20 2-2 2 2m6 0 2-2 2 2" fill="none" stroke="#21243b" strokeWidth="2" /></>,
    shades: <><path d="M8 16h8v5H8zm10 0h8v5h-8zM16 17h2" fill="#22263c" stroke="#22263c" strokeWidth="2" /></>,
    sparkle: <><path d="M12 16v6m-3-3h6m7-3v6m-3-3h6" stroke="#fff1a8" strokeWidth="2" /></>,
    sleepy: <><path d="M9 19h6m5 0h6" stroke="#21243b" strokeWidth="2" /></>,
  }
  const accessory = {
    crown: <><path d="M10 10 8 3l6 4 4-6 4 6 6-4-2 7z" fill="#ffd166" stroke="#b57f28" strokeWidth="1" /><path d="M11 9h14v3H11z" fill="#d89f39" /></>,
    tophat: <><path d="M10 8h16l-2-8H12zM8 9h20v3H8z" fill="#22263c" /><path d="M11 7h14v2H11z" fill="#e85b68" /></>,
    headband: <><path d="M7 15q11-10 26 0" fill="none" stroke="#e85b68" strokeWidth="3" /><path d="m28 11 4-5 2 6" fill="#e85b68" /></>,
    coffee: <><path d="M23 27h8v10h-8zM31 29h3v4h-3z" fill="#f4efd9" stroke="#9b745e" strokeWidth="1" /><path d="M23 30h8" stroke="#a85d43" strokeWidth="2" /><path d="M25 24v-3m4 3v-4" stroke="#e8d4a0" strokeWidth="1" /></>,
  }
  const outfit = config.outfit
  const isHeadwear = ['crown', 'tophat', 'headband'].includes(outfit)

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 44"
      role="img"
      aria-label={`${config.species} pixel character`}
      shapeRendering="crispEdges"
    >
      {isHeadwear && accessory[outfit]}
      {isAnimal && ears[config.species]}
      <path d="M9 14h22v15H9z" fill={config.skinColor} />
      {config.species === 'cat' && <path d="M8 22h3v3H8m21-3h3v3h-3" fill="#e58d9a" />}
      {config.species === 'frog' && <path d="M14 25h12v2H14z" fill="#5c9b65" />}
      {config.species === 'bear' && <path d="M15 25h10v3H15z" fill="#8d5d4b" />}
      {eyeShapes[config.eyes]}
      <path d={config.eyes === 'happy' ? 'M17 25h6m-5 1h4' : 'M17 26h6'} stroke="#754c45" strokeWidth="1.5" />
      <path d="M8 29h24v13H8z" fill={config.outfitColor} />
      {outfit === 'suit' && <><path d="M13 29h14v13H13z" fill="#f3eee0" /><path d="m17 29 3 3 3-3-2 9h-2z" fill="#e85b68" /><path d="M8 30 5 33v9h7m20-12 3 3v9h-7" fill="#293249" /></>}
      {outfit === 'hoodie' && <path d="M14 30q6 8 12 0m-8 7h4" fill="none" stroke="#aab4ca" strokeWidth="2" />}
      {outfit === 'coffee' && accessory.coffee}
      <path d="M11 42h7m4 0h7" stroke="#272b41" strokeWidth="2" />
    </svg>
  )
}
