/** Temporary UI fixtures; replace through the service adapter after the API contract is agreed. */
/** @type {import('../types/priceRequest.js').ReceivedPriceRequest[]} */
export const receivedPriceRequestFixtures = [
  {
    id: 'DEMO-PR-1001',
    productName: 'Organic Cotton Fabric',
    productCategory: 'Textiles & Fabrics',
    importerName: 'Aylin Demir',
    importerCompany: 'Marmara Home Imports',
    quantity: '3,000 meters',
    requestedAt: '2026-12-12T10:30:00Z',
    targetPrice: 'USD 4.20 / meter',
    message: 'Please share your best price and estimated lead time for this quantity.',
    status: 'Pending',
  },
  {
    id: 'DEMO-PR-1002',
    productName: 'Cotton Fabric (Premium)',
    productCategory: 'Textiles & Fabrics',
    importerName: 'Emre Kaya',
    importerCompany: 'Northstar Trading',
    quantity: '5,000 meters',
    requestedAt: '2026-12-11T14:15:00Z',
    message: 'Could you provide pricing for delivery in two batches?',
    status: 'Pending',
  },
  {
    id: 'DEMO-PR-1003',
    productName: 'Linen Blend Fabric',
    productCategory: 'Textiles & Fabrics',
    importerName: 'Mina Arslan',
    importerCompany: 'Cedar Retail Group',
    quantity: '1,200 meters',
    requestedAt: '2026-12-09T08:45:00Z',
    status: 'Under review',
  },
]
