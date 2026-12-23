import { useState } from 'react'
import CharacterAvatar from './CharacterAvatar.jsx'
import { AVATAR_OPTIONS, DEFAULT_AVATAR } from '../utils/avatar.js'

const ELEVATOR_ART = `${import.meta.env.BASE_URL}assets/elevator/elevator-bg.png`
const TABS = [
  { id: 'species', label: 'Species', icon: '♧' },
  { id: 'color', label: 'Color', icon: '◈' },
  { id: 'accessory', label: 'Hat / Accessory', icon: '✦' },
  { id: 'name', label: 'Name', icon: '✎' },
]
const EXPRESSIONS = [
  ['happy', 'Happy'],
  ['neutral', 'Neutral'],
  ['sad', 'Sad'],
]
const SPECIES_LABELS = {
  cat: 'Cat',
  bunny: 'Bunny',
  bear: 'Bear',
  frog: 'Frog',
  fox: 'Fox',
  dog: 'Dog',
  cow: 'Cow',
  axolotl: 'Axolotl',
  human: 'Human',
}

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
  const [activeTab, setActiveTab] = useState(initialProfile ? 'species' : 'name')
  const [previewExpression, setPreviewExpression] = useState('neutral')
  const setField = (field, value) => setAvatar((current) => ({ ...current, [field]: value }))

  function randomize() {
    setAvatar({
      species: randomItem(AVATAR_OPTIONS.species),
      skinColor: randomItem(AVATAR_OPTIONS.skinColors),
      outfit: randomItem(AVATAR_OPTIONS.accessories.map(([key]) => key)),
      outfitColor: randomItem(AVATAR_OPTIONS.outfitColors),
      hairStyle: randomItem(AVATAR_OPTIONS.hairStyles),
      eyes: 'cute',
    })
    setPreviewExpression(randomItem(['happy', 'neutral', 'sad']))
  }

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
        <div className="modal-eyebrow">WALL STREET CHARACTER DESK</div>
        <h2 id="creator-title">{initialProfile ? 'Tune your' : 'Meet your'} <span>little trader.</span></h2>
        <p className="creator-intro">Pick a pal for the elevator. Every floor gets a new face.</p>
        <form onSubmit={submit}>
          <div className="creator-elevator-preview">
            <img className="creator-elevator-art" src={ELEVATOR_ART} alt="" aria-hidden="true" />
            <div className="preview-elevator-readout">FL 0 <span>◆</span></div>
            <div className="creator-preview-character">
              <CharacterAvatar avatarConfig={avatar} expression={previewExpression} size={154} />
            </div>
            <div className="preview-player-name">{name.trim() || 'YOUR NAME'}</div>
          </div>
          <div className="creator-expression-tester" role="group" aria-label="Preview character expression">
            <span>FACE PREVIEW</span>
            {EXPRESSIONS.map(([expression, label]) => (
              <button
                key={expression}
                type="button"
                className={previewExpression === expression ? 'expression-test-option active' : 'expression-test-option'}
                onClick={() => setPreviewExpression(expression)}
                aria-pressed={previewExpression === expression}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="creator-tabs" role="tablist" aria-label="Character customization">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={activeTab === tab.id ? 'creator-tab active' : 'creator-tab'}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.icon}</span>{tab.label}
              </button>
            ))}
          </div>
          <div className="creator-tab-panel" role="tabpanel">
            {activeTab === 'species' && (
              <>
                <fieldset className="creator-field">
                  <legend>CHOOSE YOUR PAL</legend>
                  <div className="creator-options">{AVATAR_OPTIONS.species.map((species) => (
                    <OptionButton key={species} active={avatar.species === species} onClick={() => setField('species', species)}>
                      {SPECIES_LABELS[species] || species}
                    </OptionButton>
                  ))}</div>
                </fieldset>
                {avatar.species === 'human' && (
                  <fieldset className="creator-field">
                    <legend>HAIRSTYLE</legend>
                    <div className="creator-options">{AVATAR_OPTIONS.hairStyles.map((style) => (
                      <OptionButton key={style} active={avatar.hairStyle === style} onClick={() => setField('hairStyle', style)}>{style}</OptionButton>
                    ))}</div>
                  </fieldset>
                )}
              </>
            )}
            {activeTab === 'color' && (
              <div className="creator-color-groups">
                <ColorSwatches label="FUR / SKIN" colors={AVATAR_OPTIONS.skinColors} value={avatar.skinColor} onChange={(value) => setField('skinColor', value)} />
                <ColorSwatches label="OUTFIT" colors={AVATAR_OPTIONS.outfitColors} value={avatar.outfitColor} onChange={(value) => setField('outfitColor', value)} />
              </div>
            )}
            {activeTab === 'accessory' && (
              <fieldset className="creator-field">
                <legend>HAT, OUTFIT OR LITTLE EXTRA</legend>
                <div className="creator-options">{AVATAR_OPTIONS.accessories.map(([value, label]) => (
                  <OptionButton key={value} active={avatar.outfit === value} onClick={() => setField('outfit', value)}>{label}</OptionButton>
                ))}</div>
              </fieldset>
            )}
            {activeTab === 'name' && (
              <div className="creator-name-panel">
                <label className="creator-name-label" htmlFor="display-name">TRADER NAME</label>
                <input
                  id="display-name"
                  className="api-input"
                  maxLength="20"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Penny Pixel"
                  autoFocus
                />
                <p>Your name appears on the floor ticker and daily recap.</p>
              </div>
            )}
          </div>

          <div className="creator-actions">
            <button type="button" className="secondary-button" onClick={randomize}>Surprise me <span>✦</span></button>
            <button type="submit" className="primary-button" disabled={!name.trim()}>{initialProfile ? 'Save character' : 'Save & ride'} <span>→</span></button>
          </div>
        </form>
      </section>
    </div>
  )
}
