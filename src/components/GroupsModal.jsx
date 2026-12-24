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
  const [copiedKey, setCopiedKey] = useState('')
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

  async function copyGroupValue(group, kind) {
    const code = String(group.invite_code || '').trim().toUpperCase()
    if (!code) {
      setLocalError('This group does not have an invite code.')
      return
    }
    const key = `${group.id}:${kind}`
    try {
      await navigator.clipboard.writeText(kind === 'code' ? code : inviteUrl(code))
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey((current) => current === key ? '' : current), 1600)
      setLocalError('')
    } catch (copyError) {
      console.error(`Unable to copy the Wally group invite ${kind}.`, copyError)
      setLocalError(`Could not copy the invite ${kind}. Check clipboard permissions.`)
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
          {groups.map((group) => {
            const code = String(group.invite_code || '').trim().toUpperCase()
            return (
              <article key={group.id} className={`group-row${group.id === activeGroupId ? ' active' : ''}`}>
                <button type="button" className="group-select" onClick={() => onSelect(group.id)} aria-pressed={group.id === activeGroupId}>
                  <span className="group-name-code">
                    <strong>{group.name}</strong>
                    <span className="group-code-pill">CODE: {code || 'UNAVAILABLE'}</span>
                  </span>
                  <small>{group.id === activeGroupId ? 'ACTIVE GROUP' : 'SELECT GROUP'}</small>
                </button>
                <div className="group-copy-actions">
                  <button type="button" className="group-copy group-copy-code" onClick={() => copyGroupValue(group, 'code')} disabled={!code} aria-label={`Copy invite code for ${group.name}`}>
                    {copiedKey === `${group.id}:code` ? 'COPIED!' : 'COPY CODE'}
                  </button>
                  <button type="button" className="group-copy group-copy-link" onClick={() => copyGroupValue(group, 'link')} disabled={!code} aria-label={`Copy invite link for ${group.name}`}>
                    {copiedKey === `${group.id}:link` ? 'COPIED!' : 'COPY LINK'}
                  </button>
                </div>
              </article>
            )
          })}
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
