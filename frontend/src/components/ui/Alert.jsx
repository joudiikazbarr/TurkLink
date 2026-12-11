import './Alert.css'

const alertRoles = {
  success: 'status',
  error: 'alert',
  warning: 'alert',
  info: 'status',
}

function Alert({ children, className = '', variant = 'info', ...props }) {
  const classes = ['ui-alert', `ui-alert--${variant}`, className].filter(Boolean).join(' ')

  return (
    <div
      {...props}
      className={classes}
      role={alertRoles[variant] || 'status'}
      aria-live={variant === 'error' || variant === 'warning' ? 'assertive' : 'polite'}
    >
      {children}
    </div>
  )
}

export default Alert
