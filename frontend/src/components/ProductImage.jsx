 feature/dashboard-branding
function ProductImage({ src, alt, className = '' }) {
  if (src) {
    return <img className={className} src={src} alt={alt} />
  }

  return (
    <div
      className={className}
      role="img"
      aria-label={`${alt} (image unavailable)`}
      style={{
        display: 'grid',
        placeItems: 'center',
        minHeight: '160px',
        background: '#f2f4f7',
        color: '#667085',
        fontSize: '13px',
      }}
    >
      Image unavailable
    </div>
  )
}

export default ProductImage
=======
// Product image with a placeholder: the products API returns
// "image": null when a product has no image.
function ProductImage({ src, alt, className = '' }) {
  if (src) {
    return <img className={className} src={src} alt={alt} />
  }

  return (
    <div
      className={className}
      role="img"
      aria-label={`${alt} (image unavailable)`}
      style={{
        display: 'grid',
        placeItems: 'center',
        minHeight: '160px',
        background: '#f2f4f7',
        color: '#667085',
        fontSize: '13px',
      }}
    >
      Image unavailable
    </div>
  )
}

export default ProductImage
 main
