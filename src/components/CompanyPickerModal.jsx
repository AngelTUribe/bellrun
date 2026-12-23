import { useMemo } from 'react'

export default function CompanyPickerModal({ companies, selectedSymbols, search, onSearch, onToggle, onClose }) {
  const matches = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = query
      ? companies.filter((company) => company.symbol.toLowerCase().includes(query) || company.name.toLowerCase().includes(query))
      : companies
    return filtered.slice(0, 10)
  }, [companies, search])

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card company-picker-modal" role="dialog" aria-modal="true" aria-labelledby="company-picker-title">
        <button className="modal-close" onClick={onClose} aria-label="Close company picker">×</button>
        <div className="modal-eyebrow">PERSONALIZE YOUR MARKET</div>
        <h2 id="company-picker-title">Pick your four.<br /><span>Play what you know.</span></h2>
        <p className="modal-intro">Search a curated list of {companies.length} large-cap companies. Your equal-split benchmark uses the same four picks.</p>
        <div className="picked-heading"><span>YOUR LINEUP</span><strong>{selectedSymbols.length} / 4</strong></div>
        <div className="picked-companies">
          {selectedSymbols.map((symbol) => {
            const company = companies.find((item) => item.symbol === symbol)
            return company && <button key={symbol} className="picked-chip" onClick={() => onToggle(symbol)} aria-label={`Remove ${company.name} from lineup`}><b>{symbol}</b><span>×</span></button>
          })}
          {Array.from({ length: Math.max(0, 4 - selectedSymbols.length) }, (_, index) => <span className="empty-pick" key={`empty-${index}`}>+ Add stock</span>)}
        </div>
        <label className="company-search-label" htmlFor="company-search">SEARCH BY COMPANY OR TICKER</label>
        <div className="company-search">
          <span aria-hidden="true">⌕</span>
          <input id="company-search" type="search" autoFocus autoComplete="off" placeholder="Try Apple or AAPL" value={search} onChange={(event) => onSearch(event.target.value)} />
          {search && <button onClick={() => onSearch('')} aria-label="Clear search">×</button>}
        </div>
        <div className="company-results" aria-live="polite">
          <div className="results-caption">{search ? `${matches.length} MATCH${matches.length === 1 ? '' : 'ES'}` : 'POPULAR LARGE-CAP PICKS'}</div>
          {matches.length === 0 && <p className="no-companies">No matches. Try another company name or ticker.</p>}
          {matches.map((company) => {
            const selected = selectedSymbols.includes(company.symbol)
            const full = selectedSymbols.length >= 4
            return (
              <button key={company.symbol} className={`company-result${selected ? ' company-selected' : ''}`} onClick={() => onToggle(company.symbol)} disabled={!selected && full} aria-pressed={selected}>
                <span className="result-symbol">{company.symbol}</span>
                <span className="result-company-name">{company.name}<small>{company.sector}</small></span>
                <span className="result-add">{selected ? 'IN LINEUP' : full ? 'REMOVE ONE' : '+ ADD'}</span>
              </button>
            )
          })}
        </div>
        <button className="primary-button modal-action" onClick={onClose} disabled={selectedSymbols.length !== 4}>{selectedSymbols.length === 4 ? 'Save my four picks' : `Choose ${4 - selectedSymbols.length} more`} <span>→</span></button>
        <p className="company-picker-note">Simulated prices only · No real money is involved.</p>
      </section>
    </div>
  )
}
