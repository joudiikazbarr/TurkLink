import Spinner from './Spinner.jsx'
import './Button.css'

function Button({
  children,
  className = '',
  disabled = false,
  loading = false,
  size = 'medium',
  type = 'button',
  variant = 'primary',
  ...props
}) {
  const classes = [
    'ui-button',
    `ui-button--${variant}`,
    `ui-button--${size}`,
    loading && 'ui-button--loading',
    className,
  ].filter(Boolean).join(' ')

  return (
    <button
      {...props}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading && <Spinner size="small" decorative />}
      {children}
    </button>
  )
}

export default Button
