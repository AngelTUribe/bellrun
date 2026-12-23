import { useState } from 'react'
import PixelAvatar from './PixelAvatar.jsx'
import { AVATAR_OPTIONS, DEFAULT_AVATAR } from '../utils/avatar.js'

const EYE_OPTIONS = ['classic', 'happy', 'shades', 'sparkle', 'sleepy']
const OUTFIT_OPTIONS = [
  ['suit', 'Suit & tie'], ['hoodie', 'Hoodie'], ['crown', 'Crown'],
  ['tophat', 'Top hat'], ['headband', 'Headband'], ['coffee', 'Coffee cup'],
]

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)]
}

export default function CharacterCreator({ initialProfile, onSave, onClose }) {
  const [name, setName] = useState(initialProfile?.name || '')
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR, ...initialProfile?.avatarConfig })
  const setField = (field, value) => setAvatar((current) => ({ ...current, [field]: value }))
  const randomize = () => setAvatar({
    species: randomItem(AVATAR_OPTIONS.species),
    skinColor: randomItem(AVATAR_OPTIONS.skinColors),
    eyes: randomItem(EYE_OPTIONS),
    outfit: randomItem(OUTFIT_OPTIONS.map(([key]) => key)),
    outfitColor: randomItem(AVATAR_OPTIONS.outfitColors),
  })

  function submit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    onSave({ id: initialProfile?.id || 'local-player', name: trimmedName.slice(0, 20), avatarConfig: avatar })
  }

  return (
    <div className="modal-backdrop creator-backdrop" onMouseDown={(event) => event.target === event.currentTarget && initialProfile && onClose()}>
      <section className="modal-card character-creator" role="dialog" aria-modal="true" aria-labelledby="creator-title">
        {initialProfile && <button className="modal-close" onClick={onClose} aria-label="Close character editor">×</button>}
        <div className="modal-eyebrow">YOUR LITTLE WALL STREET SELF</div>
        <h2 id="creator-title">{initialProfile ? 'Edit your' : 'Make your'} <span>character.</span></h2>
        <p className="creator-intro">Pick a name and a tiny face for the trading floor.</p>
        <form onSubmit={submit}>
          <label className="creator-name-label" htmlFor="display-name">DISPLAY NAME</label>
          <input id="display-name" className="api-input" maxLength="20" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Penny Pixel" autoFocus />
          <div className="avatar-preview"><PixelAvatar avatarConfig={avatar} size={104} /><span>{name.trim() || 'YOUR NAME'}</span></div>
          <fieldset className="creator-group">
            <legend>SPECIES</legend>
            <div className="choice-row">{AVATAR_OPTIONS.species.map((species) => <button type="button" className={avatar.species === species ? 'choice-chip selected' : 'choice-chip'} key={species} onClick={() => setField('species', species)}>{species}</button>)}</div>
          </fieldset>
          <fieldset className="creator-group">
            <legend>SKIN / FUR</legend>
            <div className="swatch-row">{AVATAR_OPTIONS.skinColors.map((color) => <button type="button" className={`color-swatch${avatar.skinColor === color ? ' selected' : ''}`} key={color} style={{ backgroundColor: color }} onClick={() => setField('skinColor', color)} aria-label={`Skin color ${color}`} aria-pressed={avatar.skinColor === color} />)}</div>
          </fieldset>
          <fieldset className="creator-group">
            <legend>EYES / EXPRESSION</legend>
            <div className="choice-row">{EYE_OPTIONS.map((eyes) => <button type="button" className={avatar.eyes === eyes ? 'choice-chip selected' : 'choice-chip'} key={eyes} onClick={() => setField('eyes', eyes)}>{eyes === 'shades' ? 'cool shades' : eyes}</button>)}</div>
          </fieldset>
          <fieldset className="creator-group">
            <legend>OUTFIT / ACCESSORY</legend>
            <div className="choice-row">{OUTFIT_OPTIONS.map(([value, label]) => <button type="button" className={avatar.outfit === value ? 'choice-chip selected' : 'choice-chip'} key={value} onClick={() => setField('outfit', value)}>{label}</button>)}</div>
          </fieldset>
          <fieldset className="creator-group">
            <legend>OUTFIT COLOR</legend>
            <div className="swatch-row">{AVATAR_OPTIONS.outfitColors.map((color) => <button type="button" className={`color-swatch${avatar.outfitColor === color ? ' selected' : ''}`} key={color} style={{ backgroundColor: color }} onClick={() => setField('outfitColor', color)} aria-label={`Outfit color ${color}`} aria-pressed={avatar.outfitColor === color} />)}</div>
          </fieldset>
          <div className="creator-actions">
            <button type="button" className="secondary-button" onClick={randomize}>Randomize ✦</button>
            <button type="submit" className="primary-button" disabled={!name.trim()}>{initialProfile ? 'Save character' : 'Start playing'} <span>→</span></button>
          </div>
        </form>
      </section>
    </div>
  )
}
