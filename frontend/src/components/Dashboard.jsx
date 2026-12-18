import { useEffect, useState } from 'react'
import BrandLogo from './BrandLogo.jsx'
import Icon from './Icon.jsx'
import MyProducts from './MyProducts.jsx'
import Products from './Products.jsx'
import ReceivedPriceRequestsPage from './ReceivedPriceRequestsPage.jsx'
import ShoppingCart from './ShoppingCart.jsx'
import Alert from './ui/Alert.jsx'
import Button from './ui/Button.jsx'
import Card from './ui/Card.jsx'
import Input from './ui/Input.jsx'
import './Dashboard.css'
import { dashboardDemoData } from '../data/dashboardDemoData.js'

function getTimeGreeting() {
  const hour = new Date().getHours()

  if (hour < 5 || hour >= 21) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const rfqImageById = {
  'RFQ-1047': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'textiles'),
  'RFQ-1046': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'packaging'),
  'RFQ-1045': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'gears'),
  'RFQ-1044': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'textiles'),
  'RFQ-1043': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'packaging'),
}

const dashboardNavigationItems = [
  { label: 'Dashboard', icon: 'home', group: 'WORKSPACE' },
  { label: 'Find Suppliers', icon: 'searchUser', group: 'WORKSPACE' },
  { label: 'Products', icon: 'layers', group: 'WORKSPACE' },
  { label: 'Shopping Cart', icon: 'box', group: 'WORKSPACE' },
  { label: 'My Products', icon: 'layers', group: 'WORKSPACE' },
  { label: 'My RFQs', icon: 'document', group: 'WORKSPACE' },
  { label: 'Messages', icon: 'message', group: 'WORKSPACE' },
  { label: 'Settings', icon: 'settings', group: 'ACCOUNT' },
]

function getNavigationLabel(label, role) {
  if (role === 'Exporter' && label === 'Find Suppliers') return 'Find Buyers'
  if (role === 'Exporter' && label === 'My RFQs') return 'Received Price Requests'
  return label
}

function Sidebar({ role, currentPage, onNavigate, cartItemCount }) {
  const groups = ['WORKSPACE', 'ACCOUNT'].map((title) => ({
    title,
    items: dashboardNavigationItems.filter((item) => (
      item.group === title
      && (item.label !== 'Shopping Cart' || role === 'Importer')
      && (role === 'Exporter'
        ? item.label !== 'Products'
        : item.label !== 'My Products')
    )),
  }))

  return (
    <aside className="dashboard-sidebar">
      <button className="dashboard-logo" type="button" aria-label="TurkLink home">
        <BrandLogo compactOnTablet showTagline={false} />
      </button>

      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        {groups.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-group-title">{group.title}</p>
            {group.items.map(({ label, icon }) => {
              const visibleLabel = getNavigationLabel(label, role)
              const accessibleLabel = label === 'Shopping Cart' && cartItemCount > 0
                ? `${visibleLabel}, ${cartItemCount} items`
                : visibleLabel

              return (
                <button
                  key={label}
                  type="button"
                  className={`${currentPage === label ? 'active' : ''} ${label === 'Settings' ? 'settings-nav-item' : ''}`.trim()}
                  aria-label={accessibleLabel}
                  aria-current={currentPage === label ? 'page' : undefined}
                  title={visibleLabel}
                  onClick={() => onNavigate(label)}
                >
                  <Icon name={icon} size={20} />
                  <span>{visibleLabel}</span>
                  {label === 'Messages' && <span className="message-badge">5</span>}
                  {label === 'Shopping Cart' && cartItemCount > 0 && (
                    <span className="message-badge">
                      {cartItemCount > 99 ? '99+' : cartItemCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

    </aside>
  )
}

function Topbar({
  onLogout,
  isSigningOut,
  userName,
  role,
  searchValue,
  onSearchChange,
  searchScope,
  onSearchScopeChange,
}) {
  const [profileOpen, setProfileOpen] = useState(false)
  const roleTitle = role === 'Exporter' ? 'Seller / Export Manager' : 'Buyer / Procurement Manager'

  return (
    <header className="dashboard-topbar">
      <div className="topbar-search-area">
        <label className="dashboard-search">
          <Icon name="search" size={19} />
          <input
            type="search"
            placeholder="Search suppliers, products, RFQs..."
            aria-label="Search suppliers, products, RFQs"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        <details className="global-filter">
          <summary><Icon name="filter" size={16} /><span>Filters</span></summary>
          <div className="global-filter-menu">
            <label htmlFor="search-scope">Search in</label>
            <select id="search-scope" value={searchScope} onChange={(event) => onSearchScopeChange(event.target.value)}>
              <option value="all">Everything</option>
              <option value="suppliers">Suppliers</option>
              <option value="rfqs">RFQs & products</option>
            </select>
          </div>
        </details>
      </div>
      <div className="topbar-actions">
        <button type="button" className="notification-button" aria-label="Notifications, 3 unread">
          <Icon name="bell" size={20} />
          <span className="topbar-count notification-count">3</span>
        </button>
        <button type="button" className="messages-button" aria-label="Messages, 5 unread">
          <Icon name="message" size={19} />
          <span className="topbar-count">5</span>
        </button>
        <div className="profile-wrap">
          <button
            type="button"
            className="profile-button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <span className="profile-avatar">{userName.charAt(0).toLocaleUpperCase()}</span>
            <span className="profile-copy">
              <strong>{userName}</strong>
              <small>{roleTitle}</small>
            </span>
            <span className="down-arrow">⌄</span>
          </button>
          {profileOpen && (
            <div className="profile-menu" role="menu">
              <div className="profile-menu-summary">
                <strong>{userName}</strong>
                <span>{roleTitle}</span>
              </div>
              <button type="button" role="menuitem">Profile</button>
              <button
                type="button"
                role="menuitem"
                onClick={onLogout}
                disabled={isSigningOut}
                aria-busy={isSigningOut}
              >
                {isSigningOut ? 'Signing out…' : 'Log out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function SupplierCard({ supplier }) {
  return (
    <Card as="article" className="supplier-card" padding="none">
      <div className={`supplier-image supplier-image-${supplier.imageType}`}>
        <img className="supplier-photo" src={supplier.image} alt={supplier.imageAlt} />
        {supplier.imageCredit && (
          <a
            className="supplier-image-credit"
            href={supplier.imageCreditUrl}
            target="_blank"
            rel="noreferrer"
            title={`Image credit: ${supplier.imageCredit}`}
          >
            {supplier.imageCredit}
          </a>
        )}
        <span className="verified"><Icon name="check" size={13} /> Verified</span>
      </div>
      <div className="supplier-details">
        <div className="supplier-heading">
          <span className={`supplier-symbol ${supplier.color}`}><Icon name={supplier.icon} size={17} /></span>
          <div>
            <h3>{supplier.name}</h3>
            <p><Icon name="pin" size={12} />{supplier.city}</p>
            <p className="supplier-rating"><b>★</b> {supplier.rating} <span>({supplier.reviews} reviews)</span></p>
          </div>
        </div>
        <div className="supplier-meta">
          <p><Icon name="layers" size={14} /> {supplier.category}</p>
          <p><Icon name="truck" size={15} /> <span>Lead time: <b>{supplier.lead} days</b></span></p>
          <button type="button">View Profile <Icon name="arrow" size={13} /></button>
        </div>
      </div>
    </Card>
  )
}

function ProductMark({ type }) {
  if (type === 'fabric') {
    return <span className="product-mark fabric-mark"><span /><span /><span /></span>
  }
  if (type === 'box') {
    return <span className="product-mark box-mark"><span /></span>
  }
  return <span className="product-mark gear-mark"><Icon name="settings" size={27} /></span>
}

function PlaceholderPage({ title, onBack }) {
  return (
    <section className="dashboard-placeholder">
      <div>
        <p className="placeholder-eyebrow">TurkLink Workspace</p>
        <h1>{title}</h1>
        <p>This {title.toLowerCase()} view is ready for your trade workflow.</p>
        <Button type="button" onClick={onBack}>Back to Dashboard</Button>
      </div>
    </section>
  )
}

function DashboardHero({ greeting, firstName, role }) {
  return (
    <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
      <div className="hero-copy">
        <h1 id="dashboard-greeting">{greeting}, <span>{firstName}</span> <span className="welcome-wave" aria-hidden="true">👋</span></h1>
        <p>{role === 'Exporter' ? "Here's an overview of your export activity." : "Here's an overview of your procurement activity."}</p>
      </div>
      <span className="hero-role-tag">TurkLink {role === 'Exporter' ? 'Seller' : 'Buyer'}</span>
    </section>
  )
}

function QuickStatus({ rfqs }) {
  const metrics = [
    { label: 'Total RFQs', value: rfqs.length, icon: 'document', tone: 'red' },
    {
      label: 'Offers Received',
      value: rfqs.reduce((total, rfq) => total + (rfq.status === 'Offers Received' ? rfq.offers : 0), 0),
      icon: 'layers',
      tone: 'green',
    },
    {
      label: 'Pending Review',
      value: rfqs.filter((rfq) => rfq.status === 'Pending Review').length,
      icon: 'clock',
      tone: 'yellow',
    },
  ]

  return (
    <section className="quick-status-grid" aria-label="Quick status">
      {metrics.map((metric) => (
        <article className={`quick-status-card ${metric.tone}`} key={metric.label}>
          <span className="quick-status-icon"><Icon name={metric.icon} size={26} /></span>
          <span className="quick-status-copy">
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </span>
          <Icon name="chevron" size={18} />
        </article>
      ))}
    </section>
  )
}

function FindSuppliersPage({ role, suppliers, searchValue, onSearchChange }) {
  return (
    <section className="find-suppliers-page">
      <div className="section-heading">
        <div>
          <h1>{role === 'Exporter' ? 'Find Buyers' : 'Find Suppliers'}</h1>
          <p>Search trade partners by name, location, or product category.</p>
        </div>
      </div>
      <label className="find-suppliers-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          placeholder="Search suppliers..."
          aria-label="Search suppliers by name, location, or category"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>
      <div className="supplier-list">
        {suppliers.length > 0
          ? suppliers.map((supplier) => <SupplierCard key={supplier.name} supplier={supplier} />)
          : <p className="empty-state" role="status">No suppliers match your search.</p>}
      </div>
    </section>
  )
}

function RecentRFQs({ rfqs, onViewAll, onSelect }) {
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const filteredRFQs = rfqs.filter((rfq) => {
    const searchableText = `${rfq.id} ${rfq.product} ${rfq.category} ${rfq.status}`.toLocaleLowerCase()
    return searchableText.includes(query.trim().toLocaleLowerCase())
      && (statusFilter === 'all' || rfq.status === statusFilter)
  })
  const usedImageSources = new Set()
  const imageSupplierByRfqId = new Map()
  filteredRFQs.forEach((rfq) => {
    const imageSupplier = rfqImageById[rfq.id]
    if (imageSupplier?.image && !usedImageSources.has(imageSupplier.image)) {
      usedImageSources.add(imageSupplier.image)
      imageSupplierByRfqId.set(rfq.id, imageSupplier)
    }
  })

  return (
    <section className="recent-rfq-section">
      <div className="section-heading rfq-section-heading">
        <div>
          <h2>Recent RFQs</h2>
        </div>
        <button type="button" className="view-rfq-link" onClick={onViewAll}>View All RFQs <Icon name="arrow" size={15} /></button>
      </div>
      <div className="rfq-toolbar">
        <label className="rfq-local-search">
          <Icon name="search" size={17} />
          <input
            type="search"
            placeholder="Search RFQs..."
            aria-label="Search recent RFQs"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="rfq-filter-wrap">
          <button
            type="button"
            className={`rfq-filter-button ${filterOpen ? 'selected' : ''}`}
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen((open) => !open)}
          >
            <Icon name="filter" size={16} />Filter
          </button>
          {filterOpen && (
            <label className="rfq-filter-menu">
              <span>Status</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value)
                  setFilterOpen(false)
                }}
              >
                <option value="all">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Offers Received">Offers Received</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Accepted">Accepted</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="rfq-table-wrap">
        <table className="rfq-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">RFQ ID</th>
              <th scope="col">Category</th>
              <th scope="col">Quantity</th>
              <th scope="col">Last Updated</th>
              <th scope="col">Status</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredRFQs.map((rfq) => (
              <RecentRFQRow
                key={rfq.id}
                rfq={rfq}
                imageSupplier={imageSupplierByRfqId.get(rfq.id)}
                onSelect={onSelect}
              />
            ))}
            {filteredRFQs.length === 0 && (
              <tr><td className="rfq-table-empty" colSpan="7">No RFQs match your search or filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function RecentRFQRow({ rfq, imageSupplier, onSelect }) {
  const [imageUnavailable, setImageUnavailable] = useState(false)

  return (
    <tr>
      <td>
        <div className="rfq-table-product">
          {imageSupplier?.image && !imageUnavailable ? (
            <img
              className="rfq-table-thumbnail"
              src={imageSupplier.image}
              alt=""
              onError={() => setImageUnavailable(true)}
            />
          ) : (
            <span className="rfq-table-thumbnail-fallback" aria-hidden="true">
              <ProductMark type={rfq.icon} />
            </span>
          )}
          <strong>{rfq.product}</strong>
        </div>
      </td>
      <td className="rfq-table-id">{rfq.id}</td>
      <td>{rfq.category}</td>
      <td>{rfq.quantity}</td>
      <td>{rfq.date}</td>
      <td><span className={`rfq-status ${rfq.status.toLowerCase().replaceAll(' ', '-')}`}>{rfq.status}</span></td>
      <td>
        <Button type="button" variant="outline" className="rfq-row-action" onClick={() => onSelect(rfq)}>
          View
        </Button>
      </td>
    </tr>
  )
}

function QuickActions({ role, onFindSuppliers, onCreate }) {
  const actions = [
    {
      title: role === 'Exporter' ? 'Find Buyers' : 'Find Suppliers',
      description: 'Discover and connect with verified trade partners.',
      icon: 'searchUser',
      onClick: onFindSuppliers,
    },
    {
      title: role === 'Exporter' ? 'Create Offer' : 'Create RFQ',
      description: role === 'Exporter' ? 'Share an offer with importers.' : 'Request a quotation for your products.',
      icon: 'plus',
      onClick: onCreate,
    },
  ]

  return (
    <section className="quick-actions-section" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title">Quick Actions</h2>
      <div className="quick-actions-grid">
        {actions.map((action) => (
          <button type="button" className="quick-action-card" key={action.title} onClick={action.onClick}>
            <span className="quick-action-icon"><Icon name={action.icon} size={28} /></span>
            <span className="quick-action-copy">
              <strong>{action.title}</strong>
              <span>{action.description}</span>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        ))}
      </div>
    </section>
  )
}

function Dashboard({ role, userName, onLogout, isSigningOut = false, logoutError = '' }) {
  const [rfqOpen, setRfqOpen] = useState(false)
  const [selectedRfq, setSelectedRfq] = useState(null)
  const [greeting, setGreeting] = useState(getTimeGreeting)
  const [currentPage, setCurrentPage] = useState('Dashboard')
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchScope, setSearchScope] = useState('all')
  const [cartItems, setCartItems] = useState([])
  const cartItemCount = cartItems.reduce((count, item) => count + item.quantity, 0)
  const firstName = userName.trim().split(/\s+/)[0]
  const pageTitle = role === 'Exporter' && currentPage === 'Find Suppliers'
    ? 'Find Buyers'
    : getNavigationLabel(currentPage, role)

  useEffect(() => {
    const greetingTimer = window.setInterval(() => {
      setGreeting(getTimeGreeting())
    }, 60_000)

    return () => window.clearInterval(greetingTimer)
  }, [])

  const searchTerm = globalSearch.trim().toLocaleLowerCase()
  const visibleSuppliers = dashboardDemoData.suppliers.filter((supplier) => (
    (searchScope === 'all' || searchScope === 'suppliers')
    && `${supplier.name} ${supplier.city} ${supplier.category}`.toLocaleLowerCase().includes(searchTerm)
  ))
  const visibleRFQs = dashboardDemoData.rfqs.filter((rfq) => (
    (searchScope === 'all' || searchScope === 'rfqs')
    && `${rfq.id} ${rfq.product} ${rfq.category} ${rfq.status}`.toLocaleLowerCase().includes(searchTerm)
  ))

  function addProductToCart(product) {
    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === product.id)
      if (existingItem) {
        return currentItems.map((item) => (
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ))
      }

      return [...currentItems, { ...product, quantity: 1 }]
    })
  }

  function increaseCartItemQuantity(productId) {
    setCartItems((currentItems) => currentItems.map((item) => (
      item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
    )))
  }

  function decreaseCartItemQuantity(productId) {
    setCartItems((currentItems) => currentItems.map((item) => (
      item.id === productId
        ? { ...item, quantity: Math.max(1, item.quantity - 1) }
        : item
    )))
  }

  function removeCartItem(productId) {
    setCartItems((currentItems) => currentItems.filter(
      (item) => item.id !== productId
    ))
  }

  return (
    <div className="dashboard-page">
      <Sidebar
        role={role}
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        cartItemCount={cartItemCount}
      />
      <div className="dashboard-shell">
        <Topbar
          onLogout={onLogout}
          isSigningOut={isSigningOut}
          userName={userName}
          role={role}
          searchValue={globalSearch}
          onSearchChange={setGlobalSearch}
          searchScope={searchScope}
          onSearchScopeChange={setSearchScope}
        />
        {logoutError && (
          <Alert variant="error" className="dashboard-logout-error">
            {logoutError}
          </Alert>
        )}
        <main className="dashboard-main">
          {currentPage === 'Dashboard' ? (
            <div className="dashboard-home">
              <DashboardHero greeting={greeting} firstName={firstName} role={role} />
              <QuickStatus rfqs={dashboardDemoData.rfqs} />
              <RecentRFQs
                rfqs={visibleRFQs}
                onViewAll={() => setCurrentPage('My RFQs')}
                onSelect={setSelectedRfq}
              />
              <QuickActions
                role={role}
                onFindSuppliers={() => setCurrentPage('Find Suppliers')}
                onCreate={() => setRfqOpen(true)}
              />
            </div>
          ) : role === 'Exporter' && (currentPage === 'Products' || currentPage === 'My Products') ? (
            <MyProducts userName={userName} />
          ) : currentPage === 'Products' && role === 'Importer' ? (
            <Products
              userName={userName}
              role={role}
              searchQuery={globalSearch}
              onSearchQueryChange={setGlobalSearch}
              searchScope={searchScope}
              onSearchScopeChange={setSearchScope}
              onAddToCart={addProductToCart}
            />
          ) : currentPage === 'Shopping Cart' && role === 'Importer' ? (
            <ShoppingCart
              items={cartItems}
              onIncreaseQuantity={increaseCartItemQuantity}
              onDecreaseQuantity={decreaseCartItemQuantity}
              onRemoveItem={removeCartItem}
              onBrowseProducts={() => setCurrentPage('Products')}
            />
          ) : currentPage === 'Find Suppliers' ? (
            <FindSuppliersPage
              role={role}
              suppliers={visibleSuppliers}
              searchValue={globalSearch}
              onSearchChange={setGlobalSearch}
            />
          ) : role === 'Exporter' && currentPage === 'My RFQs' ? (
            <ReceivedPriceRequestsPage />
          ) : (
            <PlaceholderPage title={pageTitle} onBack={() => setCurrentPage('Dashboard')} />
          )}
        </main>
      </div>

      {rfqOpen && (
        <div className="rfq-modal-backdrop" role="presentation" onMouseDown={() => setRfqOpen(false)}>
          <section className="rfq-modal" role="dialog" aria-modal="true" aria-labelledby="rfq-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setRfqOpen(false)} aria-label="Close">×</button>
            <h2 id="rfq-modal-title">{role === 'Exporter' ? 'Create Offer' : 'Create RFQ'}</h2>
            <p>Enter your trade requirements to start receiving offers.</p>
            <Input label="Product name" type="text" placeholder="e.g. Cotton fabric" />
            <Input label="Quantity" type="text" placeholder="e.g. 5,000 meters" />
            <Button type="button" variant="primary" className="compare-button" onClick={() => setRfqOpen(false)}>Submit</Button>
          </section>
        </div>
      )}
      {selectedRfq && (
        <div className="rfq-modal-backdrop" role="presentation" onMouseDown={() => setSelectedRfq(null)}>
          <section className="rfq-modal rfq-detail-modal" role="dialog" aria-modal="true" aria-labelledby="rfq-detail-title" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setSelectedRfq(null)} aria-label="Close">×</button>
            <p className="placeholder-eyebrow">{selectedRfq.id}</p>
            <h2 id="rfq-detail-title">{selectedRfq.product}</h2>
            <dl className="rfq-detail-list">
              <div><dt>Category</dt><dd>{selectedRfq.category}</dd></div>
              <div><dt>Quantity</dt><dd>{selectedRfq.quantity}</dd></div>
              <div><dt>Status</dt><dd>{selectedRfq.status}</dd></div>
              <div><dt>Last updated</dt><dd>{selectedRfq.date}</dd></div>
            </dl>
            <Button type="button" variant="primary" className="compare-button" onClick={() => setSelectedRfq(null)}>
              {selectedRfq.status === 'Offers Received' ? 'Compare Offers' : 'Close'}
              {selectedRfq.status === 'Offers Received' && <Icon name="arrow" size={16} />}
            </Button>
          </section>
        </div>
      )}
    </div>
  )
}

export default Dashboard
