import textilesImage from '../assets/supplier-textiles.jpg'
import packagingImage from '../assets/supplier-packaging.jpg'
import gearsImage from '../assets/supplier-gears.jpg'

// Demo fixtures only; replace this module with API-backed data when a backend is available.
export const dashboardDemoData = {
  statsByRole: {
    Importer: [
      { icon: 'document', title: 'Active RFQs', value: '12', trend: '+20%', badge: '3 pending approval', badgeTone: 'warning', sparkline: [32, 40, 35, 55, 48, 69, 65, 87] },
      { icon: 'tag', title: 'Offers Received', value: '28', trend: '+47%', badge: '8 new offers', badgeTone: 'success', sparkline: [28, 38, 35, 48, 43, 67, 60, 91] },
      { icon: 'bookmark', title: 'Saved Suppliers', value: '16', trend: '+14%', badge: 'Textiles, Packaging, Parts', badgeTone: 'neutral', sparkline: [42, 48, 41, 58, 52, 64, 59, 76] },
      { icon: 'chat', title: 'Unread Messages', value: '5', trend: '+2', badge: 'Chat with Suppliers', badgeTone: 'info', sparkline: [25, 30, 27, 45, 37, 55, 52, 70] },
    ],
    Exporter: [
      { icon: 'document', title: 'Active Offers', value: '12', trend: '+20%', badge: '3 pending approval', badgeTone: 'warning', sparkline: [32, 40, 35, 55, 48, 69, 65, 87] },
      { icon: 'tag', title: 'Orders Received', value: '28', trend: '+47%', badge: '8 new offers', badgeTone: 'success', sparkline: [28, 38, 35, 48, 43, 67, 60, 91] },
      { icon: 'bookmark', title: 'Saved Buyers', value: '16', trend: '+14%', badge: 'Textiles, Packaging, Parts', badgeTone: 'neutral', sparkline: [42, 48, 41, 58, 52, 64, 59, 76] },
      { icon: 'chat', title: 'Unread Messages', value: '5', trend: '+2', badge: 'Chat with Suppliers', badgeTone: 'info', sparkline: [25, 30, 27, 45, 37, 55, 52, 70] },
    ],
  },
  suppliers: [
    {
      name: 'Anatolia Textiles',
      city: 'Bursa, Türkiye',
      rating: '4.8',
      reviews: 124,
      category: 'Textiles & Fabrics',
      lead: '7–14',
      color: 'red',
      icon: 'tag',
      image: textilesImage,
      imageType: 'textiles',
      imageAlt: 'Rows of colorful fabric rolls at a textile market',
      imageCredit: 'Daniel Aufgang · CC BY 3.0',
      imageCreditUrl: 'https://commons.wikimedia.org/wiki/File:Rolls_of_fabric_of_multiple_colors_(181099191).jpg',
    },
    {
      name: 'Marmara Packaging',
      city: 'Istanbul, Türkiye',
      rating: '4.7',
      reviews: 98,
      category: 'Packaging & Packaging Materials',
      lead: '5–10',
      color: 'blue',
      icon: 'box',
      image: packagingImage,
      imageType: 'packaging',
      imageAlt: 'Cardboard packages arranged in a large distribution warehouse',
    },
    {
      name: 'Ege Industrial Parts',
      city: 'Izmir, Türkiye',
      rating: '4.8',
      reviews: 76,
      category: 'Industrial Parts & Components',
      lead: '10–20',
      color: 'red',
      icon: 'settings',
      image: gearsImage,
      imageType: 'gears',
      imageAlt: 'Close-up of rugged industrial metal gear teeth',
      imageCredit: 'Bernard Spragg · CC0',
      imageCreditUrl: 'https://commons.wikimedia.org/wiki/File:Industrial_teeth._(11389368083).jpg',
    },
  ],
  rfqs: [
    { id: 'RFQ-1047', product: 'Cotton Fabric (Premium)', category: 'Textiles & Fabrics', quantity: '5,000 meters', status: 'Offers Received', offers: 6, date: 'Dec 5, 2026', icon: 'fabric' },
    { id: 'RFQ-1046', product: 'Corrugated Boxes', category: 'Packaging & Materials', quantity: '10,000 pcs', status: 'Pending Review', offers: 0, date: 'Dec 4, 2026', icon: 'box' },
    { id: 'RFQ-1045', product: 'Metal Gears (Type A)', category: 'Industrial Parts', quantity: '2,000 pcs', status: 'Accepted', offers: 0, date: 'Dec 2, 2026', icon: 'gear' },
    { id: 'RFQ-1044', product: 'Printed Textile Fabric', category: 'Textiles & Fabrics', quantity: '2,000 meters', status: 'Closed', offers: 0, date: 'Dec 1, 2026', icon: 'fabric' },
  ],
}
