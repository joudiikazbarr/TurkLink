import textilesImage from '../assets/supplier-textiles.jpg'
import packagingImage from '../assets/supplier-packaging.jpg'
import gearsImage from '../assets/supplier-gears.jpg'

export const productsData = [
  {
    id: 'TR-TEX-001',
    name: 'Premium Cotton Fabric',
    image: textilesImage,
    description: '100% combed Turkish cotton fabric suitable for apparel and home textiles.',
    category: 'Textiles & Fabrics',
    price: 4.8,
    currency: 'USD',
    availableQuantity: 12000,
    exporterName: 'Anatolia Textiles',
    exporterCountry: 'Türkiye',
  },
  {
    id: 'TR-PKG-002',
    name: 'Corrugated Packaging Boxes',
    image: packagingImage,
    description: 'Durable, recyclable corrugated cartons for shipping and retail packaging.',
    category: 'Packaging & Materials',
    price: 0.42,
    currency: 'USD',
    availableQuantity: 50000,
    exporterName: 'Marmara Packaging',
    exporterCountry: 'Türkiye',
  },
  {
    id: 'TR-IND-003',
    name: 'Precision Industrial Gears',
    image: gearsImage,
    description: 'CNC-machined steel gears manufactured for industrial machinery applications.',
    category: 'Industrial Parts & Components',
    price: 18.5,
    currency: 'USD',
    availableQuantity: 2500,
    exporterName: 'Ege Industrial Parts',
    exporterCountry: 'Türkiye',
  },
]
