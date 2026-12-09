import './Footer.css'

function Footer({
  children = '© 2026 TurkLink. All rights reserved.',
  className = '',
  ...props
}) {
  const classes = ['page-footer', className].filter(Boolean).join(' ')

  return <footer {...props} className={classes}>{children}</footer>
}

export default Footer
