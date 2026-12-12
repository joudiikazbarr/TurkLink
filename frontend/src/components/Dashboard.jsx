import { useEffect, useState } from 'react'
import BrandLogo from './BrandLogo.jsx'
import Icon from './Icon.jsx'
import Products from './Products.jsx'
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

function getCurrentDate() {
  return new Date()
}

const rfqImageById = {
  'RFQ-1047': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'textiles'),
  'RFQ-1046': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'packaging'),
  'RFQ-1045': dashboardDemoData.suppliers.find((supplier) => supplier.imageType === 'gears'),
}

const dashboardNavigationItems = [
  { label: 'Dashboard', icon: 'home', group: 'WORKSPACE' },
  { label: 'Find Suppliers', icon: 'searchUser', group: 'WORKSPACE' },
  { label: 'Products', icon: 'layers', group: 'WORKSPACE' },
  { label: 'My RFQs', icon: 'document', group: 'WORKSPACE' },
  { label: 'Messages', icon: 'message', group: 'WORKSPACE' },
  { label: 'Settings', icon: 'settings', group: 'ACCOUNT' },
]

function getNavigationLabel(label, role) {
  return role === 'Exporter' && label === 'Find Suppliers' ? 'Find Buyers' : label
}

function Sidebar({ role, currentPage, onNavigate }) {
  const groups = ['WORKSPACE', 'ACCOUNT'].map((title) => ({
    title,
    items: dashboardNavigationItems.filter((item) => item.group === title),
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

              return (
                <button
                  key={label}
                  type="button"
                  className={`${currentPage === label ? 'active' : ''} ${label === 'Settings' ? 'settings-nav-item' : ''}`.trim()}
                  aria-label={visibleLabel}
                  aria-current={currentPage === label ? 'page' : undefined}
                  title={visibleLabel}
                  onClick={() => onNavigate(label)}
                >
                  <Icon name={icon} size={20} />
                  <span>{visibleLabel}</span>
                  {label === 'Messages' && <span className="message-badge">5</span>}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-art" aria-hidden="true">
        <svg viewBox="0 0 260 150">
          <g fill="#f3bec4">
            <path d="M15 118h230v8H15zM30 126h200v7H30z" />
            <path d="M38 70l55-17 2 64H38zM49 73l32-8 1 14H49zM49 92h32v12H49z" />
            <path d="M82 87h76v27H82zM93 93h17v21H93zM118 93h17v21h-17zM143 93h6v21h-6z" />
            <path d="M158 76l52-17 18 52h-70zM171 78l31-9 8 31h-39z" />
            <path d="M22 111h196l-18 18H39z" />
          </g>
          <g fill="#c71f37">
            <path d="M38 70h57v3H38zM82 87h76v4H82zM158 76h70v4h-70z" />
            <circle cx="58" cy="82" r="4" fill="#fff" /><circle cx="67" cy="82" r="4" fill="#fff" />
          </g>
        </svg>
      </div>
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

function DashboardHero({ greeting, firstName, role, date, onCreate }) {
  return (
    <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
      <div className="hero-copy">
        <div className="hero-title-row">
          <h1 id="dashboard-greeting">Welcome back, <span>{firstName}</span></h1>
          <span className="hero-role-tag">TurkLink {role === 'Exporter' ? 'Seller' : 'Buyer'}</span>
        </div>
        <p><Icon name="calendar" size={15} />{greeting}<span className="hero-date-divider">·</span>{date}<span className="hero-date-divider">·</span>{role === 'Exporter' ? 'Grow your export opportunities' : 'Your procurement workspace'}</p>
        <div className="quick-status" aria-label="Quick status">
          <span className="quick-status-label">Quick status</span>
          <span className="quick-status-pill pending"><span />Pending</span>
        </div>
      </div>
      <Button type="button" variant="secondary" className="create-rfq" onClick={onCreate}>
        <Icon name="plus" size={18} />
        {role === 'Exporter' ? 'New Offer' : 'New RFQ'}
      </Button>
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

function RecentRFQs({ role, rfqs, onViewAll, onSelect }) {
  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const filteredRFQs = rfqs.filter((rfq) => {
    const searchableText = `${rfq.id} ${rfq.product} ${rfq.category} ${rfq.status}`.toLocaleLowerCase()
    return searchableText.includes(query.trim().toLocaleLowerCase())
      && (statusFilter === 'all' || rfq.status === statusFilter)
  })

  return (
    <section className="recent-rfq-section">
      <div className="section-heading rfq-section-heading">
        <div>
          <h2>{role === 'Exporter' ? 'Recent Opportunities' : 'Recent RFQs'}</h2>
          <p>Your latest requests and their current status.</p>
        </div>
        <button type="button" className="view-rfq-link" onClick={onViewAll}>View RFQ <Icon name="arrow" size={15} /></button>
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
                <option value="Offers Received">Offers Received</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Accepted">Accepted</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="rfq-cards-grid">
        {filteredRFQs.map((rfq) => {
          return (
            <RecentRFQCard key={rfq.id} rfq={rfq} onSelect={onSelect} />
          )
        })}
        {filteredRFQs.length === 0 && (
          <p className="rfq-cards-empty" role="status">No RFQs match your search or filters.</p>
        )}
      </div>
    </section>
  )
}

function RecentRFQCard({ rfq, onSelect }) {
  const [imageUnavailable, setImageUnavailable] = useState(false)
  const imageSupplier = rfqImageById[rfq.id]
  const statusLabel = rfq.status === 'Offers Received' ? `Offers Received (${rfq.offers})` : rfq.status
  const actionLabel = rfq.status === 'Offers Received' ? 'Compare Offers' : 'View'

  return (
    <Card as="article" className="rfq-card" padding="none">
      <div className="rfq-card__image-wrap">
        {imageSupplier?.image && !imageUnavailable ? (
          <img
            className="rfq-card__image"
            src={imageSupplier.image}
            alt={imageSupplier.imageAlt || rfq.product}
            onError={() => setImageUnavailable(true)}
          />
        ) : (
          <div className="rfq-card__image-fallback" role="img" aria-label={`${rfq.product} image unavailable`}>
            <Icon name="box" size={28} />
            <span>Image unavailable</span>
          </div>
        )}
        {imageSupplier?.imageCredit && !imageUnavailable && (
          <a
            className="rfq-card__image-credit"
            href={imageSupplier.imageCreditUrl}
            target="_blank"
            rel="noreferrer"
            title={`Image credit: ${imageSupplier.imageCredit}`}
          >
            {imageSupplier.imageCredit}
          </a>
        )}
      </div>
      <div className="rfq-card__header">
        <span className="rfq-card__id">{rfq.id}</span>
        <span className={`rfq-status ${rfq.status.toLowerCase().replaceAll(' ', '-')}`}>
          {statusLabel}
        </span>
      </div>
      <div className="rfq-card__content">
        <h3 className="rfq-card__product">
          <ProductMark type={rfq.icon} />
          <span>{rfq.product}</span>
        </h3>
        <dl className="rfq-card__details">
          <div className="rfq-card__detail rfq-card__detail--wide">
            <dt>Category</dt>
            <dd>{rfq.category}</dd>
          </div>
          <div className="rfq-card__detail">
            <dt>Quantity</dt>
            <dd>{rfq.quantity}</dd>
          </div>
          <div className="rfq-card__detail">
            <dt>Last Updated</dt>
            <dd>{rfq.date}</dd>
          </div>
        </dl>
      </div>
      <div className="rfq-card__footer">
        <Button
          type="button"
          variant="outline"
          className="rfq-row-action"
          onClick={() => onSelect(rfq)}
        >
          {actionLabel}
        </Button>
      </div>
    </Card>
  )
}

function Dashboard({ role, userName, onLogout, isSigningOut = false, logoutError = '' }) {
  const [rfqOpen, setRfqOpen] = useState(false)
  const [selectedRfq, setSelectedRfq] = useState(null)
  const [greeting, setGreeting] = useState(getTimeGreeting)
  const [currentPage, setCurrentPage] = useState('Dashboard')
  const [currentDate, setCurrentDate] = useState(getCurrentDate)
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchScope, setSearchScope] = useState('all')
  const firstName = userName.trim().split(/\s+/)[0]
  const pageTitle = role === 'Exporter' && currentPage === 'Find Suppliers'
    ? 'Find Buyers'
    : currentPage

  useEffect(() => {
    const greetingTimer = window.setInterval(() => {
      setGreeting(getTimeGreeting())
      setCurrentDate(new Date())
    }, 60_000)

    return () => window.clearInterval(greetingTimer)
  }, [])

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(currentDate)
  const searchTerm = globalSearch.trim().toLocaleLowerCase()
  const visibleSuppliers = dashboardDemoData.suppliers.filter((supplier) => (
    (searchScope === 'all' || searchScope === 'suppliers')
    && `${supplier.name} ${supplier.city} ${supplier.category}`.toLocaleLowerCase().includes(searchTerm)
  ))
  const visibleRFQs = dashboardDemoData.rfqs.filter((rfq) => (
    (searchScope === 'all' || searchScope === 'rfqs')
    && `${rfq.id} ${rfq.product} ${rfq.category} ${rfq.status}`.toLocaleLowerCase().includes(searchTerm)
  ))

  return (
    <div className="dashboard-page">
      <Sidebar role={role} currentPage={currentPage} onNavigate={setCurrentPage} />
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
              <DashboardHero
                greeting={greeting}
                firstName={firstName}
                role={role}
                date={formattedDate}
                onCreate={() => setRfqOpen(true)}
              />

              <div className="dashboard-content-grid">
                <div className="dashboard-primary">
                  <RecentRFQs
                    role={role}
                    rfqs={visibleRFQs}
                    onViewAll={() => setCurrentPage('My RFQs')}
                    onSelect={setSelectedRfq}
                  />
                </div>
              </div>
            </div>
          ) : currentPage === 'Products' ? (
            <Products userName={userName} role={role} />
          ) : currentPage === 'Find Suppliers' ? (
            <FindSuppliersPage
              role={role}
              suppliers={visibleSuppliers}
              searchValue={globalSearch}
              onSearchChange={setGlobalSearch}
            />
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
