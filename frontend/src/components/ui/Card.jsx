import './Card.css'
import { forwardRef } from 'react'

function Card({
  as: Element = 'div',
  children,
  className = '',
  padding = 'medium',
  variant = 'default',
  ...props
}, ref) {
  const classes = [
    'ui-card',
    `ui-card--${variant}`,
    `ui-card--padding-${padding}`,
    className,
  ].filter(Boolean).join(' ')

  return <Element ref={ref} {...props} className={classes}>{children}</Element>
}

export default forwardRef(Card)
