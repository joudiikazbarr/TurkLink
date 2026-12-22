# JN-123 -- Perform Basic Performance Testing

## Task Objective

Check the main pages and basic operations for major performance issues.

**Definition of Done (JN-123):** "Main pages and operations are checked
for major performance issues."

JN-123 sets no time limits. This report records the measured times and
notes any page or operation that is clearly slow.

## Test Environment

-   **Retest date:** 22 December 2026
-   **Version tested:** `main` at commit `75889a8`
-   **Previous run:** 20 December 2026. Times were approximate, taken by
    observation, and the version and environment of that run were not
    recorded. It recorded two approximate times:
    -   Products: approximately 4 seconds (see "Products Image-Link
        Finding" below);
    -   Product Details: approximately 1 second.
-   **Where it ran:** locally, **not** on the deployed site.
    -   Frontend: the production build (`npm run build`), served with
        `vite preview` at `127.0.0.1:5173`.
    -   Backend: Django under gunicorn with 2 workers, as on Render, at
        `127.0.0.1:8000`.
    -   Django's DEBUG setting was on locally; on Render it is off. The
        effect of this difference was not measured.
    -   Database: a local PostgreSQL test database.
    -   Product image storage (Supabase Storage) was not configured, and
        no product had an image.
    -   No production data was used, and no request went to any host
        other than these local servers.
-   **Browser:** Chromium (Playwright), desktop window 1360 × 900.
-   **Test data (local only):**
    -   205 products, 195 of them available, in 3 categories, from 3
        exporters (68, 69 and 68 products).
    -   20 price requests, all for products of the first exporter.
    -   One importer and three exporters, each with a company.
-   **Test roles:** Importer and Exporter

## Method

-   Each page or operation was run **5 times**. The table shows the
    median and the slowest (max) of the 5 runs.
-   A run is timed from the click (or the page load, sign-in or typing)
    until the page content is shown **and** all of its requests to the
    server have finished.
-   The server requests made during each operation, and how long each
    took, were recorded **only for the last of the five runs**. The
    page and operation times in the tables below cover all five runs.
-   Pages that only show demo data or a placeholder make no server
    request. They are listed separately and are **not counted** as
    performance tests of the application.

## Test Results

### Main pages and operations (real application workflows)

The "Server" times in this table are from the last of the five runs.

| Page / Operation | Observed Result | Status |
|---|---|---|
| Open the site (sign-in page) | Median 59 ms, max 131 ms. Server: session check, 4 ms. | No major issue (local) |
| Sign in as Importer (to the Dashboard) | Median 847 ms, max 856 ms. Server: sign-in request, 336 ms. | No major issue (local) |
| Products (195 available products) | Median 200 ms, max 217 ms. Server: product list, 37 ms. No product had an image (see the image-link finding). | No major issue (local) |
| Product Details (open) | Median 118 ms, max 180 ms. Server: product details, 29 ms. | No major issue (local) |
| Return from Product Details to Products | Median 172 ms, max 190 ms. No server request. | No major issue (local) |
| Search products ("Product 1") | Median 416 ms, max 437 ms. Includes the intended 300 ms wait after typing before the search is sent. Server: search, 47 ms. | No major issue (local) |
| Compare 3 products | Median 119 ms, max 129 ms. Server: comparison, 27 ms. | No major issue (local) |
| Refresh on Products (full page reload) | Median 248 ms, max 315 ms. Server: session check, 22 ms; product list, 62 ms. | No major issue (local) |
| My Products (exporter, 68 products) | Median 106 ms, max 117 ms. Server: exporter's products, 35 ms. | No major issue (local) |
| Received Price Requests (exporter, 20 requests) | Median 91 ms, max 102 ms. Server: received requests, 28 ms. | No major issue (local) |

No page errors were recorded.

### Placeholder and demo pages (not counted)

These pages show fixed demo data or a placeholder and make no request to
the server. Their times only show how quickly the browser draws a static
page, so they are **not counted** as performance tests of the
application.

| Page / Operation | Observed Result | Status |
|---|---|---|
| Importer Dashboard | Demo data only. Median 63 ms, max 70 ms. No server request. | Not counted (demo page) |
| Find Suppliers | Demo data only. Median 55 ms, max 59 ms. No server request. | Not counted (demo page) |
| My RFQs (importer) | Placeholder page. Median 62 ms, max 63 ms. No server request. | Not counted (placeholder) |
| Messages | Placeholder page. Median 62 ms, max 62 ms. No server request. | Not counted (placeholder) |

### Products Image-Link Finding (suspected bottleneck)

-   **Status:** **Suspected, not confirmed.** It was not measured on the
    deployed site.
-   **Previous observation (20 December 2026):** the Products page took
    about 4 seconds to load. The environment of that run was not
    recorded.
-   **What the code does:**
    -   For each product that has an image, the product list
        (`GET /api/v1/products/`) asks Supabase Storage for a temporary
        image link.
    -   It makes one request per product, one after another
        (`products/serializers.py`, `get_image`).
    -   The more products with images, the longer the list takes.
-   **Local check:** measured directly against the backend with
    Django's test client, not through the browser.
    -   Storage was replaced by a stand-in that waits an **assumed**
        20 ms per request.
    -   All 195 available products were given an image.
    -   One product list request then made **195 separate** image-link
        requests and took **4.05 seconds**.
    -   The change was made inside a database transaction and rolled
        back afterwards.
-   **What is not known:**
    -   how long one image-link request takes on the deployed site;
    -   how many products with images the deployed site has;
    -   how much the Render free plan's start-up delay after a quiet
        period adds.
-   **Result:** this is the most likely explanation for the earlier
    4-second observation, but it is **not** a confirmed production
    measurement.

## Not Tested

These items were **not** tested and are not counted as passed:

-   **All pages and operations on the deployed site:** the frontend on
    Vercel, the backend on Render, and the database and storage on
    Supabase. All results above are local.
-   **Products with real images:** the time added by real image-link
    requests to Supabase Storage (see the image-link finding).
-   **The first request after a quiet period on the deployed backend**
    (the Render free plan's start-up delay).

## Overall Result

-   **Checked locally:** the main pages and operations of the
    application, for both roles, on `main` at `75889a8`.
-   **No major issue locally:**
    -   Every page and operation finished in under 0.5 seconds, except
        sign-in (median 0.85 seconds).
    -   In the last run of each item, every server request finished in
        under 0.35 seconds.
-   **Not counted:** the four placeholder and demo pages.
-   **One suspected bottleneck:** the product list creates image links
    one product at a time. A local check with an assumed delay matches
    the earlier 4-second observation. It is **not confirmed** on the
    deployed site, which was not tested.

## Scope Note

This report covers only the basic performance checks required by JN-123.
No additional parent-story testing is included, and no security,
usability or reliability testing is part of it. No application code was
changed for this report.
