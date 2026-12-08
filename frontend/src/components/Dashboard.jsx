import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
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

function Sidebar({ role, currentPage, onNavigate }) {
  const groups = [
    {
      title: 'WORKSPACE',
      items: [
        ['Dashboard', 'home'],
        ['Find Suppliers', 'searchUser'],
        ['Products', 'layers'],
        ['My RFQs', 'document'],
        ['Messages', 'message'],
        ['Saved Suppliers', 'bookmark'],
      ],
    },
    {
      title: 'OPERATIONS',
      items: [
        ['Orders & Logistics', 'truck'],
        ['Analytics', 'chart'],
      ],
    },
    {
      title: 'ACCOUNT',
      items: [['Settings', 'settings']],
    },
  ]

  return (
    <aside className="dashboard-sidebar">
      <button className="dashboard-logo" type="button" aria-label="TurkLink home">
        <span className="brand-mark">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M6 38c8-1 13-5 16-11 4-8 10-14 20-17-2 9-7 16-14 21-6 4-12 6-22 7z" fill="currentColor" />
            <path d="M11 30c5-7 11-12 19-16-5 7-8 14-7 23-4-1-8-3-12-7z" fill="white" />
          </svg>
        </span>
        <span>
          <strong>TurkLink</strong>
          <small>B2B Trade Platform</small>
        </span>
      </button>

      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        {groups.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-group-title">{group.title}</p>
            {group.items.map(([label, icon]) => {
              const visibleLabel = role === 'Exporter' && label === 'Find Suppliers' ? 'Find Buyers' : label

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
  userName,
  role,
  searchValue,
  onSearchChange,
  searchScope,
  onSearchScopeChange,
}) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [language, setLanguage] = useState('EN')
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
        <div className="language-button" role="group" aria-label="Select language">
          <button type="button" className={language === 'EN' ? 'language-active' : ''} aria-label="English" aria-pressed={language === 'EN'} onClick={() => setLanguage('EN')}>EN</button>
          <span className="language-divider" aria-hidden="true">|</span>
          <button type="button" className={language === 'AR' ? 'language-active' : ''} aria-label="Arabic" aria-pressed={language === 'AR'} onClick={() => setLanguage('AR')}>AR</button>
          <span className="language-divider" aria-hidden="true">|</span>
          <button type="button" className={language === 'TR' ? 'language-active' : ''} aria-label="Turkish" aria-pressed={language === 'TR'} onClick={() => setLanguage('TR')}>TR</button>
        </div>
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
              <button type="button" role="menuitem" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function Sparkline({ values, label }) {
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 84 + 4
    const y = 28 - (value / 100) * 23
    return `${x},${y}`
  }).join(' ')

  return (
    <svg className="stat-sparkline" viewBox="0 0 92 32" role="img" aria-label={`${label} trend`}>
      <polyline points={points} />
    </svg>
  )
}

function StatCard({ icon, title, value, trend, badge, badgeTone, sparkline }) {
  return (
    <article className="stat-card">
      <div className="stat-card-main">
        <span className="stat-icon"><Icon name={icon} size={21} /></span>
        <div className="stat-content">
          <div className="stat-title-row">
            <div>
              <p>{title}</p>
              <strong>{value}</strong>
            </div>
            <Sparkline values={sparkline} label={title} />
          </div>
          <small><span>↑ {trend}</span> vs last month</small>
        </div>
      </div>
      <span className={`stat-card-badge ${badgeTone}`}><span />{badge}</span>
    </article>
  )
}

function SupplierCard({ supplier }) {
  return (
    <article className="supplier-card">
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
    </article>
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
        <button type="button" onClick={onBack}>Back to Dashboard</button>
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
          <span className="quick-status-pill saved"><Icon name="bookmark" size={13} />Saved Suppliers</span>
        </div>
      </div>
      <button type="button" className="create-rfq" onClick={onCreate}>
        <Icon name="plus" size={18} />
        {role === 'Exporter' ? 'New Offer' : 'New RFQ'}
      </button>
    </section>
  )
}

function RecommendedSuppliers({ role, suppliers }) {
  return (
    <section className="recommended-section">
      <div className="section-heading">
        <div>
          <h2>{role === 'Exporter' ? 'Recommended Buyers' : 'Recommended Suppliers'}</h2>
          <p>{role === 'Exporter' ? 'Turkish buyers that match your products.' : 'Curated Turkish suppliers that match your interests.'}</p>
        </div>
        <button type="button">View All <Icon name="arrow" size={14} /></button>
      </div>
      <div className="supplier-list">
        {suppliers.length > 0
          ? suppliers.map((supplier) => <SupplierCard key={supplier.name} supplier={supplier} />)
          : <p className="empty-state">No suppliers match this search.</p>}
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
      <div className="rfq-table-wrap">
        <table className="rfq-table">
          <thead>
            <tr>
              <th>RFQ #</th><th>Product</th><th>Category</th><th>Quantity</th>
              <th>Status</th><th>Last Updated</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredRFQs.map((rfq) => {
              const statusLabel = rfq.status === 'Offers Received' ? `Offers Received (${rfq.offers})` : rfq.status
              const actionLabel = rfq.status === 'Offers Received' ? 'Compare Offers' : 'View'
              return (
                <tr key={rfq.id}>
                  <td><strong>{rfq.id}</strong></td>
                  <td><span className="rfq-product"><ProductMark type={rfq.icon} />{rfq.product}</span></td>
                  <td>{rfq.category}</td>
                  <td>{rfq.quantity}</td>
                  <td><span className={`rfq-status ${rfq.status.toLowerCase().replaceAll(' ', '-')}`}>{statusLabel}</span></td>
                  <td>{rfq.date}</td>
                  <td><button type="button" className="rfq-row-action" onClick={() => onSelect(rfq)}>{actionLabel}</button></td>
                </tr>
              )
            })}
            {filteredRFQs.length === 0 && (
              <tr><td className="rfq-empty-row" colSpan="7">No RFQs match your search or filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function AIRecommendations({ role }) {
  return (
    <section className="ai-panel">
      <div className="ai-panel-heading">
        <span className="ai-icon"><Icon name="sparkle" size={18} /></span>
        <span>AI Recommendations</span>
      </div>
      <h3>{role === 'Exporter' ? '3 buyers match your products' : '3 matching suppliers'}</h3>
      <p>{role === 'Exporter' ? 'Based on your catalog and active listings.' : 'Based on your RFQs, saved categories, and sourcing activity.'}</p>
      <ul>
        <li><span><Icon name="check" size={13} /></span>{role === 'Exporter' ? 'Relevant buyer categories' : 'Relevant product categories'}</li>
        <li><span><Icon name="check" size={13} /></span>{role === 'Exporter' ? 'Verified importers' : 'Verified suppliers'}</li>
        <li><span><Icon name="check" size={13} /></span>Competitive lead times</li>
      </ul>
      <button type="button" className="compare-button">Compare Offers <Icon name="arrow" size={16} /></button>
    </section>
  )
}

function Dashboard({ role, userName, onLogout }) {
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
          userName={userName}
          role={role}
          searchValue={globalSearch}
          onSearchChange={setGlobalSearch}
          searchScope={searchScope}
          onSearchScopeChange={setSearchScope}
        />
        <main className="dashboard-main">
          {currentPage === 'Dashboard' ? (
            <>
              <DashboardHero
                greeting={greeting}
                firstName={firstName}
                role={role}
                date={formattedDate}
                onCreate={() => setRfqOpen(true)}
              />

              <section className="stats-grid" aria-label="Trade statistics">
                {dashboardDemoData.statsByRole[role].map((stat) => (
                  <StatCard key={stat.title} {...stat} />
                ))}
              </section>

              <div className="dashboard-content-grid">
                <div className="dashboard-primary">
                  <RecentRFQs
                    role={role}
                    rfqs={visibleRFQs}
                    onViewAll={() => setCurrentPage('My RFQs')}
                    onSelect={setSelectedRfq}
                  />
                </div>
                <aside className="dashboard-side-column">
                  <RecommendedSuppliers role={role} suppliers={visibleSuppliers} />
                  <AIRecommendations role={role} />
                </aside>
              </div>
            </>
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
            <label>Product name<input type="text" placeholder="e.g. Cotton fabric" /></label>
            <label>Quantity<input type="text" placeholder="e.g. 5,000 meters" /></label>
            <button type="button" className="compare-button" onClick={() => setRfqOpen(false)}>Submit</button>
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
            <button type="button" className="compare-button" onClick={() => setSelectedRfq(null)}>
              {selectedRfq.status === 'Offers Received' ? 'Compare Offers' : 'Close'}
              {selectedRfq.status === 'Offers Received' && <Icon name="arrow" size={16} />}
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default Dashboard
