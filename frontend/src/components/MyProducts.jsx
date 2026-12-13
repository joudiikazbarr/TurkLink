import Alert from './ui/Alert.jsx'
import Card from './ui/Card.jsx'

function MyProducts() {
  return (
    <section className="my-products-page" aria-labelledby="my-products-title">
      <style>{`
        .my-products-page {
          min-height: 100%;
          max-width: 1440px;
          margin: 0 auto;
          padding: clamp(22px, 3vw, 36px);
          background: #f6f7fb;
          color: #182230;
          font-family: Arial, sans-serif;
        }
        .my-products-page__header {
          max-width: 980px;
          margin: 0 auto 28px;
          padding-bottom: 24px;
          border-bottom: 1px solid #e8ebf0;
        }
        .my-products-page__eyebrow {
          margin: 0 0 10px;
          color: #c6283d;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .my-products-page__title {
          margin: 0;
          color: #172433;
          font-size: clamp(28px, 3vw, 34px);
          line-height: 1.15;
          letter-spacing: -.035em;
        }
        .my-products-page__summary {
          max-width: 600px;
          margin: 11px 0 0;
          color: #667085;
          font-size: 14px;
          line-height: 1.6;
        }
        .my-products-page__dependency {
          max-width: 980px;
          margin: 0 auto;
          overflow: hidden;
          padding: 0;
          border-color: #e5e9f0;
          border-radius: 16px;
          box-shadow: 0 8px 24px rgba(16, 24, 40, .055);
        }
        .my-products-page__dependency-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 26px 28px 22px;
          border-bottom: 1px solid #edf0f4;
          background: linear-gradient(135deg, #fff 0%, #fbfcfe 100%);
        }
        .my-products-page__dependency-mark {
          display: grid;
          width: 42px;
          height: 42px;
          flex: 0 0 42px;
          place-items: center;
          border: 1px solid #f4d1d7;
          border-radius: 12px;
          background: #fff5f6;
          color: #a51d35;
          font-size: 19px;
          font-weight: 700;
        }
        .my-products-page__dependency-kicker {
          display: block;
          margin: 1px 0 7px;
          color: #a51d35;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .1em;
          text-transform: uppercase;
        }
        .my-products-page__dependency h2 {
          margin: 0;
          color: #172433;
          font-size: 19px;
          line-height: 1.35;
          letter-spacing: -.015em;
        }
        .my-products-page__dependency-body {
          display: grid;
          gap: 18px;
          padding: 24px 28px 28px;
        }
        .my-products-page__dependency-description {
          max-width: 780px;
          margin: 0;
          color: #475467;
          font-size: 14px;
          line-height: 1.7;
        }
        .my-products-page__dependency .ui-alert {
          margin: 0;
          padding: 14px 16px;
          border-radius: 10px;
          line-height: 1.6;
        }
        .my-products-page__dependency ul {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin: 0;
          padding: 0;
          list-style: none;
          color: #475467;
          font-size: 13px;
          line-height: 1.6;
        }
        .my-products-page__dependency li {
          position: relative;
          min-width: 0;
          padding: 14px 15px 14px 38px;
          border: 1px solid #e9edf3;
          border-radius: 10px;
          background: #fbfcfe;
        }
        .my-products-page__dependency li::before {
          position: absolute;
          top: 20px;
          left: 17px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #c6283d;
          content: '';
        }
        @media (max-width: 600px) {
          .my-products-page { padding: 22px 16px; }
          .my-products-page__header { margin-bottom: 22px; padding-bottom: 20px; }
          .my-products-page__dependency-header { gap: 12px; padding: 20px 18px; }
          .my-products-page__dependency-body { gap: 15px; padding: 18px; }
          .my-products-page__dependency h2 { font-size: 17px; }
          .my-products-page__dependency ul { grid-template-columns: 1fr; }
        }
        @media (max-width: 430px) {
          .my-products-page { padding: 20px 13px; }
          .my-products-page__dependency-mark { width: 36px; height: 36px; flex-basis: 36px; }
          .my-products-page__dependency-header { gap: 10px; padding: 17px 15px; }
          .my-products-page__dependency-body { padding: 16px 15px 18px; }
        }
      `}</style>

      <header className="my-products-page__header">
        <p className="my-products-page__eyebrow">Exporter workspace</p>
        <h1 className="my-products-page__title" id="my-products-title">My Products</h1>
        <p className="my-products-page__summary">
          Review and manage the products listed by your company.
        </p>
      </header>

      <Card
        as="section"
        className="my-products-page__dependency"
        padding="none"
        aria-labelledby="my-products-dependency-title"
      >
        <div className="my-products-page__dependency-header">
          <span className="my-products-page__dependency-mark" aria-hidden="true">!</span>
          <div>
            <span className="my-products-page__dependency-kicker">Backend dependency</span>
            <h2 id="my-products-dependency-title">Secure product management needs backend support</h2>
          </div>
        </div>
        <div className="my-products-page__dependency-body">
          <p className="my-products-page__dependency-description">
            Product data and edit/delete controls are not shown until the API can
            verify product ownership. This prevents the page from displaying
            sample data or exposing another exporter&apos;s products.
          </p>
          <Alert variant="warning">
            The current product API has no exporter-owned product list, update,
            or delete operation. The existing list and detail reads are restricted
            to importers.
          </Alert>
          <ul>
            <li>A list operation scoped to the authenticated exporter&apos;s company.</li>
            <li>Update and delete operations that enforce the same ownership check server-side.</li>
          </ul>
        </div>
      </Card>
    </section>
  )
}

export default MyProducts
