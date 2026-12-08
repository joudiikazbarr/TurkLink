
import { useState } from 'react'
import './App.css'
import Dashboard from './components/Dashboard.jsx'

function getAccountStorageKey(email) {
  return `turklink.account.${email.trim().toLowerCase()}`
}

function getNameFromEmail(email) {
  const emailName = email.trim().split('@')[0].split(/[._+-]/)[0]

  if (!emailName) return email.trim()
  return `${emailName.charAt(0).toLocaleUpperCase()}${emailName.slice(1)}`
}

function App() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('Importer')
  const [rememberMe, setRememberMe] = useState(false)
  const [page, setPage] = useState('auth')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [userName, setUserName] = useState('')
  const [registrationMessage, setRegistrationMessage] = useState('')

  const isLogin = mode === 'login'

  function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const submittedEmail = String(formData.get('email') || '').trim()

    if (isLogin) {
      const savedName = localStorage.getItem(getAccountStorageKey(submittedEmail))
      setUserName(savedName?.trim() || getNameFromEmail(submittedEmail))
      setPage('dashboard')
      return
    }

    const submittedName = String(formData.get('fullName') || '').trim()
    localStorage.setItem(getAccountStorageKey(submittedEmail), submittedName)
    setEmail(submittedEmail)
    setPassword('')
    setFullName('')
    setRegistrationMessage('Account created. Sign in to continue.')
    setMode('login')
  }

  function handleLogout() {
    setMode('login')
    setUserName('')
    setPage('auth')
  }

  if (page === 'dashboard') {
    return <Dashboard role={role} userName={userName} onLogout={handleLogout} />
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="logo" aria-label="TurkLink">
          <span className="logo-icon">TL</span>
          <span>Turk<span className="logo-accent">Link</span></span>
        </div>

        <div className="nav-right">
          <span className="nav-description">Smart B2B Trade Platform</span>
          <label>
            <span className="visually-hidden">Language</span>
            <select defaultValue="English" aria-label="Language">
              <option>English</option>
              <option>Arabic</option>
              <option>Turkish</option>
            </select>
          </label>
        </div>
      </header>

      <main className="auth-container">
        <section className="welcome-section">
          <span className="welcome-tag">WELCOME TO TURKLINK</span>
          <h1>
            Connect. Trade. <span>Grow.</span>
          </h1>
          <p>
            A smart marketplace that connects importers and exporters,
            helping businesses discover trusted partners and grow globally.
          </p>

          <div className="feature-list">
            <div>Verified business partners</div>
            <div>Secure B2B communication</div>
            <div>Smart product and supplier discovery</div>
          </div>

          <div className="welcome-footer">
            <span>Built for modern B2B trade</span>
            <span>•</span>
            <span>Reliable • Fast • Secure</span>
          </div>
        </section>

        <section className="form-section" aria-label={isLogin ? 'Login' : 'Sign up'}>
          <form className="form-card" onSubmit={handleSubmit}>
            <div className="form-tabs" role="tablist" aria-label="Authentication type">
              <button
                type="button"
                className={isLogin ? 'active' : ''}
                role="tab"
                aria-selected={isLogin}
                onClick={() => {
                  setMode('login')
                  setRegistrationMessage('')
                }}
              >
                Login
              </button>
              <button
                type="button"
                className={!isLogin ? 'active' : ''}
                role="tab"
                aria-selected={!isLogin}
                onClick={() => {
                  setMode('signup')
                  setRegistrationMessage('')
                }}
              >
                Sign Up
              </button>
            </div>

            <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
            <p className="form-subtitle">
              {isLogin
                ? 'Sign in to continue to your TurkLink workspace.'
                : 'Join TurkLink and start connecting with trade partners.'}
            </p>

            {registrationMessage && isLogin && (
              <p className="registration-message" role="status">{registrationMessage}</p>
            )}

            {!isLogin && (
              <>
                <label htmlFor="full-name">Full Name</label>
                <input
                  id="full-name"
                  name="fullName"
                  type="text"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  required
                />
              </>
            )}

            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <label>I am an</label>
            <div className="role-options" role="radiogroup" aria-label="Account role">
              {['Importer', 'Exporter'].map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={role === option}
                  className={role === option ? 'selected' : ''}
                  onClick={() => setRole(option)}
                >
                  {option}
                </button>
              ))}
            </div>

            {isLogin ? (
              <div className="forgot-password">
                <label className="remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                  />
                  Remember me
                </label>
                <a href="#forgot-password">Forgot password?</a>
              </div>
            ) : null}

            <button type="submit" className="submit-button">
              {isLogin ? 'Login' : 'Create Account'}
            </button>

            <div className="switch-text">
              {isLogin ? 'New to TurkLink?' : 'Already have an account?'}{' '}
              <button type="button" onClick={() => {
                setMode(isLogin ? 'signup' : 'login')
                setRegistrationMessage('')
              }}>
                {isLogin ? 'Create an account' : 'Login'}
              </button>
            </div>
          </form>
        </section>
      </main>

      <footer className="page-footer">
        © 2026 TurkLink. All rights reserved.
      </footer>
    </div>
  )
}

export default App
