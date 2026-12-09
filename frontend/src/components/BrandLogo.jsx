import './BrandLogo.css'

function BrandLogo({ compact = false, compactOnTablet = false, showTagline = true, className = '' }) {
  const classes = [
    'brand-logo',
    compact && 'brand-logo--compact',
    compactOnTablet && 'brand-logo--compact-on-tablet',
    className,
  ].filter(Boolean).join(' ')

  return (
    <span
      className={classes}
      role="img"
      aria-label={showTagline ? 'TurkLink. Compare. Connect. Trade.' : 'TurkLink'}
    >
      <svg className="brand-logo__mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <rect x="4" y="5" width="16" height="38" rx="7" fill="#101820" />
        <rect x="28" y="5" width="16" height="38" rx="7" fill="#C6283D" />
        <rect x="15" y="12" width="18" height="3.5" rx="1.75" fill="#D6A84B" />
        <rect x="15" y="22.25" width="18" height="3.5" rx="1.75" fill="#D6A84B" />
        <rect x="15" y="32.5" width="18" height="3.5" rx="1.75" fill="#D6A84B" />
      </svg>
      <span className="brand-logo__copy" aria-hidden="true">
        <span className="brand-logo__wordmark"><span>Turk</span><span>Link</span></span>
        {showTagline && <span className="brand-logo__tagline">Compare. Connect. Trade.</span>}
      </span>
    </span>
  )
}

export default BrandLogo
