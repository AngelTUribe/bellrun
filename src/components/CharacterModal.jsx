import { useState } from 'react'
import PixelAvatar from './PixelAvatar.jsx'
import { AVATAR_OPTIONS, DEFAULT_AVATAR } from '../utils/avatar.js'

const TABS = [
  { id: 'species', label: 'Species', icon: '♟' },
  { id: 'colors', label: 'Colors', icon: '◈' },
  { id: 'face', label: 'Face', icon: '◉' },
  { id: 'outfit', label: 'Outfit', icon: '♜' },
]
const EYE_OPTIONS = [['cute', 'Cute'], ['happy', 'Happy'], ['shades', 'Shades'], ['sparkle', 'Sparkle'], ['sleepy', 'Sleepy']]
const OUTFIT_OPTIONS = [
  ['suit', 'Suit & tie'], ['hoodie', 'Hoodie'], ['crown', 'Gold crown'],
  ['tophat', 'Top hat'], ['headband', 'Headband'], ['coffee', 'Coffee mug'],
]

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)]
}

function OptionButton({ active, onClick, children }) {
  return <button type="button" className={`creator-option${active ? ' active' : ''}`} onClick={onClick} aria-pressed={active}>{children}</button>
}

function ColorSwatches({ label, colors, value, onChange }) {
  return (
    <fieldset className="creator-field">
      <legend>{label}</legend>
      <div className="swatch-row">{colors.map((color) => (
        <button key={color} type="button" className={`color-swatch${value === color ? ' selected' : ''}`} style={{ backgroundColor: color }} onClick={() => onChange(color)} aria-label={`${label} ${color}`} aria-pressed={value === color} />
      ))}</div>
    </fieldset>
  )
}

export default function CharacterModal({ initialProfile, onSave, onClose }) {
  const [name, setName] = useState(initialProfile?.name || '')
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR, ...initialProfile?.avatarConfig })
  const [activeTab, setActiveTab] = useState('species')
  const setField = (field, value) => setAvatar((current) => ({ ...current, [field]: value }))
  const randomize = () => setAvatar({
    species: randomItem(AVATAR_OPTIONS.species),
    skinColor: randomItem(AVATAR_OPTIONS.skinColors),
    eyes: randomItem(EYE_OPTIONS.map(([key]) => key)),
    outfit: randomItem(OUTFIT_OPTIONS.map(([key]) => key)),
    outfitColor: randomItem(AVATAR_OPTIONS.outfitColors),
    hairStyle: randomItem(AVATAR_OPTIONS.hairStyles),
  })

  function submit(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    onSave({ id: initialProfile?.id || 'local-player', name: trimmedName.slice(0, 20), avatarConfig: avatar })
  }

  return (
    <div className="modal-backdrop creator-backdrop" onMouseDown={(event) => event.target === event.currentTarget && initialProfile && onClose()}>
      <section className="modal-card character-modal" role="dialog" aria-modal="true" aria-labelledby="creator-title">
        {initialProfile && <button className="modal-close" onClick={onClose} aria-label="Close character editor">×</button>}
        <div className="modal-eyebrow">YOUR LITTLE PIECE OF WALLY</div>
        <h2 id="creator-title">{initialProfile ? 'Edit your' : 'Meet your'} <span>Wally avatar.</span></h2>
        <p className="creator-intro">Name your trader and make them feel at home in the elevator.</p>
        <form onSubmit={submit}>
          <label className="creator-name-label" htmlFor="display-name">DISPLAY NAME</label>
          <input id="display-name" className="api-input" maxLength="20" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Penny Pixel" autoFocus />

          <div className="creator-elevator-preview">
            <div className="preview-shaft-decoration"><i /><i /><i /></div>
            <div className="preview-elevator-readout">FL 0 <span>◆</span></div>
            <div className="preview-elevator-cab"><PixelAvatar avatarConfig={avatar} size={132} /></div>
            <div className="preview-floor-lights"><i /><i /><i /></div>
            <div className="preview-player-name">{name.trim() || 'YOUR NAME'}</div>
          </div>

          <div className="creator-tabs" role="tablist" aria-label="Character customization">
            {TABS.map((tab) => <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? 'creator-tab active' : 'creator-tab'} onClick={() => setActiveTab(tab.id)}><span>{tab.icon}</span>{tab.label}</button>)}
          </div>
          <div className="creator-tab-panel" role="tabpanel">
            {activeTab === 'species' && (
              <>
                <fieldset className="creator-field">
                  <legend>PICK YOUR SPECIES</legend>
                  <div className="creator-options">{AVATAR_OPTIONS.species.map((species) => <OptionButton key={species} active={avatar.species === species} onClick={() => setField('species', species)}>{species}</OptionButton>)}</div>
                </fieldset>
                {avatar.species === 'human' && <fieldset className="creator-field">
                  <legend>HAIRSTYLE</legend>
                  <div className="creator-options">{AVATAR_OPTIONS.hairStyles.map((style) => <OptionButton key={style} active={avatar.hairStyle === style} onClick={() => setField('hairStyle', style)}>{style}</OptionButton>)}</div>
                </fieldset>}
              </>
            )}
            {activeTab === 'colors' && (
              <div className="creator-color-groups">
                <ColorSwatches label="SKIN / FUR COLOR" colors={AVATAR_OPTIONS.skinColors} value={avatar.skinColor} onChange={(value) => setField('skinColor', value)} />
                <ColorSwatches label="OUTFIT COLOR" colors={AVATAR_OPTIONS.outfitColors} value={avatar.outfitColor} onChange={(value) => setField('outfitColor', value)} />
              </div>
            )}
            {activeTab === 'face' && <fieldset className="creator-field">
              <legend>EXPRESSION</legend>
              <div className="creator-options">{EYE_OPTIONS.map(([value, label]) => <OptionButton key={value} active={avatar.eyes === value} onClick={() => setField('eyes', value)}>{label}</OptionButton>)}</div>
            </fieldset>}
            {activeTab === 'outfit' && <fieldset className="creator-field">
              <legend>OUTFIT / ACCESSORY</legend>
              <div className="creator-options">{OUTFIT_OPTIONS.map(([value, label]) => <OptionButton key={value} active={avatar.outfit === value} onClick={() => setField('outfit', value)}>{label}</OptionButton>)}</div>
            </fieldset>}
          </div>

          <div className="creator-actions">
            <button type="button" className="secondary-button" onClick={randomize}>Randomize <span>✦</span></button>
            <button type="submit" className="primary-button" disabled={!name.trim()}>{initialProfile ? 'Save character' : 'Save & ride'} <span>→</span></button>
          </div>
        </form>
      </section>
    </div>
  )
}
