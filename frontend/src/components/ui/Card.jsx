import './Card.css'

function Card({
  as: Element = 'div',
  children,
  className = '',
  padding = 'medium',
  variant = 'default',
  ...props
}) {
  const classes = [
    'ui-card',
    `ui-card--${variant}`,
    `ui-card--padding-${padding}`,
    className,
  ].filter(Boolean).join(' ')

  return <Element {...props} className={classes}>{children}</Element>
}

export default Card
