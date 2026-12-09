import './Spinner.css'

function Spinner({ decorative = false, label = 'Loading', size = 'medium' }) {
  const spinner = <span className={`ui-spinner__circle ui-spinner__circle--${size}`} />

  if (decorative) {
    return <span className="ui-spinner" aria-hidden="true">{spinner}</span>
  }

  return (
    <span className="ui-spinner" role="status" aria-label={label}>
      {spinner}
      <span className="ui-spinner__label">{label}</span>
    </span>
  )
}

export default Spinner
