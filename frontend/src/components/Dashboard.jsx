import { useEffect, useState } from 'react'
import {
  UNREAD_CHANGED_EVENT,
  getUnreadCount,
} from '../services/conversationService.js'
import { loadWorkspace, savePage } from '../services/workspaceStorage.js'
import BrandLogo from './BrandLogo.jsx'
import Icon from './Icon.jsx'
import MessagesPage from './MessagesPage.jsx'
import { formatUnreadCount } from './messagesViewState.js'
import MyProducts from './MyProducts.jsx'
import Products from './Products.jsx'
import ReceivedPriceRequestsPage from './ReceivedPriceRequestsPage.jsx'
import Alert from './ui/Alert.jsx'
import './Dashboard.css'

function getTimeGreeting() {
  const hour = new Date().getHours()

  if (hour < 5 || hour >= 21) return 'Good night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// Only the MVP features. Dashboard statistics, Find Suppliers, RFQ widgets,
// notifications, profile and settings are outside the MVP (PO decisions
// N4, N5, N6, E7) and were removed.
const navigationItemsByRole = {
  Importer: [
    { label: 'Dashboard', icon: 'home' },
    { label: 'Products', icon: 'layers' },
    { label: 'Messages', icon: 'message' },
  ],
  Exporter: [
    { label: 'Dashboard', icon: 'home' },
    { label: 'My Products', icon: 'layers' },
    { label: 'Received Price Requests', icon: 'document' },
    { label: 'Messages', icon: 'message' },
  ],
}

const featureDescriptions = {
  Products: 'Browse, search and compare products from Turkish exporters.',
  'My Products': 'Add, edit and remove the products you offer.',
  'Received Price Requests': 'See the price requests importers sent for your products.',
  Messages: 'Read and answer your conversations.',
}

// The real total of unread messages (PO decision N10). It is loaded when the
// dashboard opens, when the user changes page and after messages are marked
// read; there is no polling (E4). A failed load hides the badge.
function useUnreadCount(currentPage) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    let active = true
    let request = 0

    function load() {
      const current = ++request
      getUnreadCount()
        .then((count) => {
          if (active && current === request) setUnreadCount(count)
        })
        .catch(() => {
          if (active && current === request) setUnreadCount(0)
        })
    }

    load()
    window.addEventListener(UNREAD_CHANGED_EVENT, load)
    return () => {
      active = false
      window.removeEventListener(UNREAD_CHANGED_EVENT, load)
    }
  }, [currentPage])

  return unreadCount
}

function getNavigationItems(role) {
  return navigationItemsByRole[role] || navigationItemsByRole.Importer
}

// The page open before a refresh, if this role can open it.
function getInitialPage(storageOwner, role) {
  const { page } = loadWorkspace(storageOwner)

  return getNavigationItems(role).some((item) => item.label === page) ? page : 'Dashboard'
}

function Sidebar({ role, currentPage, onNavigate, unreadCount }) {
  return (
    <aside className="dashboard-sidebar">
      <button className="dashboard-logo" type="button" aria-label="TurkLink home" onClick={() => onNavigate('Dashboard')}>
        <BrandLogo compactOnTablet showTagline={false} />
      </button>

      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        <div className="sidebar-group">
          <p className="sidebar-group-title">WORKSPACE</p>
          {getNavigationItems(role).map(({ label, icon }) => {
            const badge = label === 'Messages' ? formatUnreadCount(unreadCount) : ''
            return (
              <button
                key={label}
                type="button"
                className={currentPage === label ? 'active' : undefined}
                aria-label={badge ? `${label}, ${unreadCount} unread` : label}
                aria-current={currentPage === label ? 'page' : undefined}
                title={label}
                onClick={() => onNavigate(label)}
              >
                <Icon name={icon} size={20} />
                <span>{label}</span>
                {badge && <span className="message-badge" aria-hidden="true">{badge}</span>}
              </button>
            )
          })}
        </div>
      </nav>
    </aside>
  )
}

function Topbar({
  onLogout,
  isSigningOut,
  userName,
  role,
  showSearch,
  searchValue,
  onSearchChange,
  searchScope,
  onSearchScopeChange,
}) {
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <header className="dashboard-topbar">
      <div className="topbar-search-area">
        {showSearch && (
          <>
            <label className="dashboard-search">
              <Icon name="search" size={19} />
              <input
                type="search"
                placeholder="Search products or suppliers..."
                aria-label="Search products or suppliers"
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
                  <option value="rfqs">Products</option>
                </select>
              </div>
            </details>
          </>
        )}
      </div>
      <div className="topbar-actions">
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
              <small>{role}</small>
            </span>
            <span className="down-arrow">⌄</span>
          </button>
          {profileOpen && (
            <div className="profile-menu" role="menu">
              <div className="profile-menu-summary">
                <strong>{userName}</strong>
                <span>{role}</span>
              </div>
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

function DashboardHero({ greeting, firstName, role }) {
  return (
    <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
      <div className="hero-copy">
        <h1 id="dashboard-greeting">{greeting}, <span>{firstName}</span> <span className="welcome-wave" aria-hidden="true">👋</span></h1>
        <p>{role === 'Exporter' ? 'Manage your products and the price requests you receive.' : 'Find products and contact Turkish exporters.'}</p>
      </div>
      <span className="hero-role-tag">TurkLink {role}</span>
    </section>
  )
}

// Links to the real features only (PO decision N4: no statistics).
function FeatureLinks({ role, onNavigate }) {
  const features = getNavigationItems(role).filter((item) => item.label !== 'Dashboard')

  return (
    <section className="quick-actions-section" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title">Go to</h2>
      <div className="quick-actions-grid">
        {features.map(({ label, icon }) => (
          <button type="button" className="quick-action-card" key={label} onClick={() => onNavigate(label)}>
            <span className="quick-action-icon"><Icon name={icon} size={28} /></span>
            <span className="quick-action-copy">
              <strong>{label}</strong>
              <span>{featureDescriptions[label]}</span>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        ))}
      </div>
    </section>
  )
}

function Dashboard({
  role,
  userName,
  onLogout,
  isSigningOut = false,
  logoutError = '',
  storageOwner = '',
}) {
  const [greeting, setGreeting] = useState(getTimeGreeting)
  const [currentPage, setCurrentPage] = useState(() => getInitialPage(storageOwner, role))
  const [globalSearch, setGlobalSearch] = useState('')
  const [searchScope, setSearchScope] = useState('all')
  const firstName = userName.trim().split(/\s+/)[0]
  const unreadCount = useUnreadCount(currentPage)

  useEffect(() => {
    const greetingTimer = window.setInterval(() => {
      setGreeting(getTimeGreeting())
    }, 60_000)

    return () => window.clearInterval(greetingTimer)
  }, [])

  useEffect(() => {
    savePage(storageOwner, currentPage)
  }, [storageOwner, currentPage])

  return (
    <div className="dashboard-page">
      <Sidebar
        role={role}
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        unreadCount={unreadCount}
      />
      <div className="dashboard-shell">
        <Topbar
          onLogout={onLogout}
          isSigningOut={isSigningOut}
          userName={userName}
          role={role}
          showSearch={role === 'Importer' && currentPage === 'Products'}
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
          {currentPage === 'Messages' ? (
            <MessagesPage role={role} userName={userName} />
          ) : role === 'Exporter' && currentPage === 'My Products' ? (
            <MyProducts userName={userName} />
          ) : role === 'Exporter' && currentPage === 'Received Price Requests' ? (
            <ReceivedPriceRequestsPage />
          ) : role === 'Importer' && currentPage === 'Products' ? (
            <Products
              userName={userName}
              role={role}
              searchQuery={globalSearch}
              onSearchQueryChange={setGlobalSearch}
              searchScope={searchScope}
              onSearchScopeChange={setSearchScope}
              storageOwner={storageOwner}
            />
          ) : (
            <div className="dashboard-home">
              <DashboardHero greeting={greeting} firstName={firstName} role={role} />
              <FeatureLinks role={role} onNavigate={setCurrentPage} />
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
