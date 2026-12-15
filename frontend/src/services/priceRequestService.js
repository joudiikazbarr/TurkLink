import { receivedPriceRequestFixtures } from '../data/receivedPriceRequests.js'

/**
 * @typedef {import('../types/priceRequest.js').ReceivedPriceRequest} ReceivedPriceRequest
 */

/**
 * Lists received requests using the temporary frontend fixture adapter.
 * TODO: Replace this adapter with the agreed authenticated backend endpoint
 * and map its response to the ReceivedPriceRequest view model. The endpoint
 * and response shape are not yet defined by the backend implementation.
 *
 * @returns {Promise<ReceivedPriceRequest[]>}
 */
export async function listReceivedPriceRequests() {
  // Simulate network latency so the loading state is visible in the prototype.
  await new Promise((resolve) => window.setTimeout(resolve, 300))
  return receivedPriceRequestFixtures.map((request) => ({ ...request }))
}

/**
 * Maps the anticipated backend snake_case fields to the frontend view model.
 * The API call is not enabled; confirm the response contract with Backend
 * before using this mapper with live data.
 *
 * @param {Object} request
 * @returns {ReceivedPriceRequest}
 */
export function mapPriceRequest(request) {
  return {
    id: request.id,
    productName: request.product_name,
    productCategory: request.product_category,
    importerName: request.importer_name,
    importerCompany: request.importer_company,
    quantity: request.quantity,
    requestedAt: request.requested_at,
    targetPrice: request.target_price,
    message: request.message,
    status: request.status,
  }
}

// TODO: Connect the real GET /api/v1/price-requests/received/ call here once
// Backend confirms the endpoint and response fields. Keep credentials included
// and map each response record with mapPriceRequest; do not replace the mock
// adapter before that contract is agreed.
