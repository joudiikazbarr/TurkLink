
import { useState } from 'react'
import './App.css'
import BrandLogo from './components/BrandLogo.jsx'
import Dashboard from './components/Dashboard.jsx'
import Alert from './components/ui/Alert.jsx'
import Button from './components/ui/Button.jsx'
import Footer from './components/ui/Footer.jsx'
import Input from './components/ui/Input.jsx'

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
        <BrandLogo className="brand-logo--auth" showTagline={false} />

        <div className="nav-right">
          <span className="nav-description">Smart B2B Trade Platform</span>
        </div>
      </header>

      <main className="auth-container">
        <section className="welcome-section">
          <span className="welcome-tag">WELCOME TO TURKLINK</span>
          <h1>
            Compare. Connect. <span>Trade.</span>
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
              <Alert variant="success" className="registration-message">{registrationMessage}</Alert>
            )}

            {!isLogin && (
              <Input
                id="full-name"
                name="fullName"
                label="Full Name"
                placeholder="Your full name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            )}

            <Input
              id="email"
              name="email"
              type="email"
              label="Email Address"
              placeholder="name@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <Input
              id="password"
              name="password"
              type="password"
              label="Password"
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

            <Button type="submit" variant="primary" className="submit-button">
              {isLogin ? 'Login' : 'Create Account'}
            </Button>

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

      <Footer />
    </div>
  )
}

export default App
