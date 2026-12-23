import { useState } from 'react'

function inviteUrl(inviteCode) {
  const url = new URL(window.location.href)
  url.searchParams.set('group', inviteCode)
  return url.toString()
}

export default function GroupsModal({ groups, activeGroupId, onSelect, onCreate, onJoin, onClose, error }) {
  const [groupName, setGroupName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState('')
  const [localError, setLocalError] = useState('')

  async function create(event) {
    event.preventDefault()
    if (!groupName.trim()) return
    setBusy(true)
    setLocalError('')
    try {
      await onCreate(groupName.trim())
      setGroupName('')
    } catch (createError) {
      setLocalError(createError.message || 'Could not create this group.')
    } finally {
      setBusy(false)
    }
  }

  async function join(event) {
    event.preventDefault()
    if (!inviteCode.trim()) return
    setBusy(true)
    setLocalError('')
    try {
      await onJoin(inviteCode.trim())
      setInviteCode('')
    } catch (joinError) {
      setLocalError(joinError.message || 'Could not join this group.')
    } finally {
      setBusy(false)
    }
  }

  async function copyInvite(group) {
    try {
      await navigator.clipboard.writeText(inviteUrl(group.invite_code))
      setCopiedId(group.id)
      window.setTimeout(() => setCopiedId(''), 1600)
      setLocalError('')
    } catch (copyError) {
      console.error('Unable to copy the Wally group invite link.', copyError)
      setLocalError('Could not copy the invite link. Check clipboard permissions.')
    }
  }

  return (
    <div className="modal-backdrop account-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card groups-modal" role="dialog" aria-modal="true" aria-labelledby="groups-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close groups">×</button>
        <div className="modal-eyebrow">LIVE MARKET LEAGUES</div>
        <h2 id="groups-title">Your trading <span>groups.</span></h2>
        <p className="modal-intro">Invite friends to watch each other climb the Wall Street tower.</p>
        {(error || localError) && <p className="form-error" role="alert">{localError || error}</p>}
        <div className="group-list">
          {groups.length === 0 && <p className="group-empty">No groups yet. Create one or join with an invite code.</p>}
          {groups.map((group) => (
            <article key={group.id} className={`group-row${group.id === activeGroupId ? ' active' : ''}`}>
              <button type="button" className="group-select" onClick={() => onSelect(group.id)} aria-pressed={group.id === activeGroupId}>
                <strong>{group.name}</strong><small>{group.id === activeGroupId ? 'ACTIVE GROUP' : 'SELECT GROUP'}</small>
              </button>
              <button type="button" className="group-copy" onClick={() => copyInvite(group)}>
                {copiedId === group.id ? 'COPIED!' : 'COPY INVITE'}
              </button>
            </article>
          ))}
        </div>
        <form className="group-form" onSubmit={create}>
          <label className="account-field">CREATE A GROUP
            <span className="group-input-row">
              <input className="api-input" value={groupName} onChange={(event) => setGroupName(event.target.value)} maxLength={40} placeholder="Wall St Friends" />
              <button type="submit" className="primary-button" disabled={busy || !groupName.trim()}>CREATE</button>
            </span>
          </label>
        </form>
        <form className="group-form" onSubmit={join}>
          <label className="account-field">JOIN WITH INVITE CODE
            <span className="group-input-row">
              <input className="api-input" value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} maxLength={24} placeholder="AB12CD" />
              <button type="submit" className="secondary-button" disabled={busy || !inviteCode.trim()}>JOIN</button>
            </span>
          </label>
        </form>
        <button className="text-button" type="button" onClick={onClose}>Done</button>
      </section>
    </div>
  )
}
