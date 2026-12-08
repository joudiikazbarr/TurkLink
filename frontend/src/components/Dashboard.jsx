import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import './Dashboard.css'
import textilesImage from '../assets/supplier-textiles.jpg'
import packagingImage from '../assets/supplier-packaging.jpg'
import gearsImage from '../assets/supplier-gears.jpg'

const suppliers = [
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
]

const rfqs = [
  { id: 'RFQ-1047', product: 'Cotton Fabric (Premium)', quantity: '5,000 meters', status: 'Offers Received', date: 'Dec 5, 2026', icon: 'fabric' },
  { id: 'RFQ-1046', product: 'Corrugated Boxes', quantity: '10,000 pcs', status: 'Pending', date: 'Dec 4, 2026', icon: 'box' },
  { id: 'RFQ-1045', product: 'Metal Gears (Type A)', quantity: '2,000 pcs', status: 'Accepted', date: 'Dec 2, 2026', icon: 'gear' },
]

function getTimeGreeting() {
  const hour = new Date().getHours()

  if (hour < 5 || hour >= 21) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function Sidebar({ role, currentPage, onNavigate }) {
  const items = [
    ['Dashboard', 'home'],
    ['Find Suppliers', 'searchUser'],
    ['Products', 'layers'],
    ['My RFQs', 'document'],
    ['Messages', 'message'],
    ['Saved Suppliers', 'bookmark'],
    ['Settings', 'settings'],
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
        {items.map(([label, icon]) => {
          const visibleLabel = role === 'Exporter' && label === 'Find Suppliers' ? 'Find Buyers' : label

          return (
            <button
              key={label}
              type="button"
              className={`${currentPage === label ? 'active' : ''} ${label === 'Settings' ? 'settings-nav-item' : ''}`.trim()}
              aria-current={currentPage === label ? 'page' : undefined}
              onClick={() => onNavigate(label)}
            >
              <Icon name={icon} size={21} />
              <span>{visibleLabel}</span>
              {label === 'Messages' && <span className="message-badge">5</span>}
            </button>
          )
        })}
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

function Topbar({ onLogout, userName }) {
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <header className="dashboard-topbar">
      <label className="dashboard-search">
        <Icon name="search" size={20} />
        <input type="search" placeholder="Search products or suppliers..." aria-label="Search" />
      </label>
      <div className="topbar-actions">
        <button type="button" className="language-button" aria-label="Change language">
          <Icon name="globe" size={18} />
          <span>EN</span>
          <span className="down-arrow">⌄</span>
        </button>
        <button type="button" className="notification-button" aria-label="Notifications">
          <Icon name="bell" size={20} />
          <span className="notification-dot" />
        </button>
        <div className="profile-wrap">
          <button type="button" className="profile-button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>
            <span className="profile-avatar">{userName.charAt(0).toLocaleUpperCase()}</span>
            <span>{userName}</span>
            <span className="down-arrow">⌄</span>
          </button>
          {profileOpen && (
            <div className="profile-menu">
              <button type="button">Profile</button>
              <button type="button" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function StatCard({ icon, title, value, trend }) {
  return (
    <article className="stat-card">
      <span className="stat-icon"><Icon name={icon} size={24} /></span>
      <div className="stat-content">
        <div className="stat-title-row">
          <div>
            <p>{title}</p>
            <strong>{value}</strong>
          </div>
          <Icon name="chevron" size={17} />
        </div>
        <small><span>↑ {trend}</span> from last month</small>
      </div>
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
            <p><span>⊙</span> {supplier.city}</p>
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

function Dashboard({ role, userName, onLogout }) {
  const [rfqOpen, setRfqOpen] = useState(false)
  const [greeting, setGreeting] = useState(getTimeGreeting)
  const [currentPage, setCurrentPage] = useState('Dashboard')
  const firstName = userName.trim().split(/\s+/)[0]
  const pageTitle = role === 'Exporter' && currentPage === 'Find Suppliers'
    ? 'Find Buyers'
    : currentPage

  useEffect(() => {
    const greetingTimer = window.setInterval(() => {
      setGreeting(getTimeGreeting())
    }, 60_000)

    return () => window.clearInterval(greetingTimer)
  }, [])

  return (
    <div className="dashboard-page">
      <Sidebar role={role} currentPage={currentPage} onNavigate={setCurrentPage} />
      <div className="dashboard-shell">
        <Topbar onLogout={onLogout} userName={userName} />
        <main className="dashboard-main">
          {currentPage === 'Dashboard' ? (
            <>
              <section className="dashboard-welcome">
                <div>
                  <h1>{greeting}, <span>{firstName}</span></h1>
                  <p>{role === 'Exporter' ? 'Discover buyers and grow your exports.' : 'Your trade opportunities, all in one place.'}</p>
                </div>
                <button type="button" className="create-rfq" onClick={() => setRfqOpen(true)}>
                  <Icon name="plus" size={18} />
                  {role === 'Exporter' ? 'Create Offer' : 'Create RFQ'}
                </button>
              </section>

              <section className="stats-grid" aria-label="Trade statistics">
                <StatCard icon="document" title={role === 'Exporter' ? 'Active Offers' : 'Active RFQs'} value="12" trend="+20%" />
                <StatCard icon="tag" title={role === 'Exporter' ? 'Orders Received' : 'Offers Received'} value="28" trend="+47%" />
                <StatCard icon="bookmark" title={role === 'Exporter' ? 'Saved Buyers' : 'Saved Suppliers'} value="16" trend="+14%" />
                <StatCard icon="chat" title="Messages" value="5" trend="+2" />
              </section>

              <div className="dashboard-content-grid">
                <div className="dashboard-primary">
                  <section className="recommended-section">
                    <div className="section-heading">
                      <div>
                        <h2>{role === 'Exporter' ? 'Recommended Buyers' : 'Recommended Suppliers'}</h2>
                        <p>{role === 'Exporter' ? 'Verified Turkish buyers that match your products.' : 'Trusted Turkish suppliers that match your interests.'}</p>
                      </div>
                      <button type="button">View All <Icon name="arrow" size={14} /></button>
                    </div>
                    <div className="supplier-grid">
                      {suppliers.map((supplier) => <SupplierCard key={supplier.name} supplier={supplier} />)}
                    </div>
                  </section>

                  <section className="recent-rfq-section">
                    <div className="section-heading">
                      <div>
                        <h2>{role === 'Exporter' ? 'Recent Opportunities' : 'Recent RFQs'}</h2>
                        <p>Your latest requests and their current status.</p>
                      </div>
                      <button type="button">View All RFQs <Icon name="arrow" size={14} /></button>
                    </div>
                    <div className="rfq-table-wrap">
                      <table className="rfq-table">
                        <thead>
                          <tr><th>RFQ #</th><th>Product</th><th>Quantity</th><th>Status</th><th>Last Updated</th><th aria-label="Actions" /></tr>
                        </thead>
                        <tbody>
                          {rfqs.map((rfq) => (
                            <tr key={rfq.id}>
                              <td><strong>{rfq.id}</strong></td>
                              <td><span className="rfq-product"><ProductMark type={rfq.icon} />{rfq.product}</span></td>
                              <td>{rfq.quantity}</td>
                              <td><span className={`rfq-status ${rfq.status.toLowerCase().replaceAll(' ', '-')}`}><Icon name={rfq.status === 'Accepted' ? 'check' : rfq.status === 'Pending' ? 'clock' : 'document'} size={14} />{rfq.status}</span></td>
                              <td>{rfq.date}</td>
                              <td><button type="button" className="row-menu" aria-label={`Actions for ${rfq.id}`}><Icon name="dots" size={17} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>

                <aside className="ai-panel">
                  <h2><Icon name="sparkle" size={19} /> AI Recommendations</h2>
                  <h3>{role === 'Exporter' ? '3 buyers match your products' : '3 suppliers match your requirements'}</h3>
                  <p>{role === 'Exporter' ? 'Based on your catalog and active listings.' : 'Based on your recent RFQs and browsing activity.'}</p>
                  <div className="ai-art" aria-hidden="true">
                    <div className="laptop"><span /><span /><span /></div>
                  </div>
                  <ul>
                    <li><span>✓</span>{role === 'Exporter' ? 'Relevant buyer categories' : 'Relevant product categories'}</li>
                    <li><span>✓</span>{role === 'Exporter' ? 'Verified importers' : 'Verified suppliers'}</li>
                    <li><span>✓</span>Competitive lead times</li>
                  </ul>
                  <button type="button" className="compare-button">Compare Offers <Icon name="arrow" size={16} /></button>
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
    </div>
  )
}

export default Dashboard
