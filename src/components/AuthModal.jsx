import { useState } from 'react'
import { supabase, supabaseConfigError } from '../lib/supabase.js'

export default function AuthModal({ onClose, onAuthenticated, notice = '' }) {
  const [creatingAccount, setCreatingAccount] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (supabaseConfigError) {
      setError(supabaseConfigError)
      return
    }
    setBusy(true)
    try {
      const result = creatingAccount
        ? await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        : await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
      if (result.error) throw result.error
      if (!result.data.user || !result.data.session) {
        setError('Your account was created. Check your email to finish signing in.')
        return
      }
      await onAuthenticated(result.data.user, creatingAccount ? displayName.trim() : '')
      onClose()
    } catch (authError) {
      console.error('Unable to authenticate with Supabase.', authError)
      setError(authError.message || 'Sign in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop account-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close account dialog">×</button>
        <div className="modal-eyebrow">OPTIONAL WALLY ACCOUNT</div>
        <h2 id="account-title">{creatingAccount ? 'Join the' : 'Welcome'} <span>trading floor.</span></h2>
        <p className="modal-intro">{notice || 'Play solo without an account, or sign in to join a group league.'}</p>
        <form className="account-form" onSubmit={submit}>
          {creatingAccount && (
            <label className="account-field">
              DISPLAY NAME
              <input className="api-input" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={24} required autoComplete="nickname" />
            </label>
          )}
          <label className="account-field">
            EMAIL
            <input className="api-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
          </label>
          <label className="account-field">
            PASSWORD
            <input className="api-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required autoComplete={creatingAccount ? 'new-password' : 'current-password'} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button modal-action" type="submit" disabled={busy}>
            {busy ? 'One moment…' : creatingAccount ? 'Create account' : 'Sign in'} <span>→</span>
          </button>
        </form>
        <button className="text-button" type="button" onClick={() => { setCreatingAccount((value) => !value); setError('') }}>
          {creatingAccount ? 'Already have an account? Sign in' : 'New to Wally? Create an account'}
        </button>
        <button className="secondary-button account-solo-button" type="button" onClick={onClose}>Continue as a guest</button>
      </section>
    </div>
  )
}
