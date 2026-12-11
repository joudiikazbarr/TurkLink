import { useState } from 'react'
import './App.css'
import BrandLogo from './components/BrandLogo.jsx'
import Dashboard from './components/Dashboard.jsx'
import Alert from './components/ui/Alert.jsx'
import Button from './components/ui/Button.jsx'
import Footer from './components/ui/Footer.jsx'
import Input from './components/ui/Input.jsx'
import { login, register } from './services/authService.js'

function getNameFromEmail(email) {
  const emailName = email.trim().split('@')[0].split(/[._+-]/)[0]

  if (!emailName) return email.trim()

  return `${emailName.charAt(0).toUpperCase()}${emailName.slice(1)}`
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
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isLogin = mode === 'login'

  async function handleSubmit(event) {
    event.preventDefault()

    setErrorMessage('')
    setRegistrationMessage('')
    setIsSubmitting(true)

    const submittedEmail = email.trim()

    try {
      if (isLogin) {
        const response = await login({
          email: submittedEmail,
          password,
          role,
          rememberMe,
        })

        setUserName(getNameFromEmail(submittedEmail))

        if (response.role) {
          setRole(
            response.role.toLowerCase() === 'exporter'
              ? 'Exporter'
              : 'Importer'
          )
        }

        setPage('dashboard')
      } else {
        await register({
          fullName: fullName.trim(),
          email: submittedEmail,
          password,
          role,
        })

        setPassword('')
        setFullName('')
        setRegistrationMessage(
          'Account created successfully. Sign in to continue.'
        )
        setMode('login')
      }
    } catch (error) {
      setErrorMessage(error.message || 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleLogout() {
    // Local UI logout only. A backend logout endpoint is still pending.
    setMode('login')
    setPassword('')
    setUserName('')
    setPage('auth')
  }

  function switchMode(nextMode) {
    if (isSubmitting) return

    setMode(nextMode)
    setErrorMessage('')
    setRegistrationMessage('')
  }

  if (page === 'dashboard') {
    return (
      <Dashboard
        role={role}
        userName={userName}
        onLogout={handleLogout}
      />
    )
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

        <section
          className="form-section"
          aria-label={isLogin ? 'Login' : 'Sign up'}
        >
          <form className="form-card" onSubmit={handleSubmit}>
            <div
              className="form-tabs"
              role="tablist"
              aria-label="Authentication type"
            >
              <button
                type="button"
                className={isLogin ? 'active' : ''}
                role="tab"
                aria-selected={isLogin}
                disabled={isSubmitting}
                onClick={() => switchMode('login')}
              >
                Login
              </button>

              <button
                type="button"
                className={!isLogin ? 'active' : ''}
                role="tab"
                aria-selected={!isLogin}
                disabled={isSubmitting}
                onClick={() => switchMode('signup')}
              >
                Sign Up
              </button>
            </div>

            <h2>
              {isLogin ? 'Welcome back' : 'Create your account'}
            </h2>

            <p className="form-subtitle">
              {isLogin
                ? 'Sign in to continue to your TurkLink workspace.'
                : 'Join TurkLink and start connecting with trade partners.'}
            </p>

            {registrationMessage && isLogin && (
              <Alert
                variant="success"
                className="registration-message"
              >
                {registrationMessage}
              </Alert>
            )}

            {errorMessage && (
              <Alert variant="error">
                {errorMessage}
              </Alert>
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

            <div
              className="role-options"
              role="radiogroup"
              aria-label="Account role"
            >
              {['Importer', 'Exporter'].map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={role === option}
                  className={role === option ? 'selected' : ''}
                  disabled={isSubmitting}
                  onClick={() => setRole(option)}
                >
                  {option}
                </button>
              ))}
            </div>

            {isLogin && (
              <div className="forgot-password">
                <label className="remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                  />
                  Remember me
                </label>

                <a href="#forgot-password">Forgot password?</a>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="submit-button"
              loading={isSubmitting}
            >
              {isSubmitting
                ? (isLogin ? 'Signing in...' : 'Creating account...')
                : (isLogin ? 'Login' : 'Create Account')}
            </Button>

            <div className="switch-text">
              {isLogin ? 'New to TurkLink?' : 'Already have an account?'}{' '}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  switchMode(isLogin ? 'signup' : 'login')
                }
              >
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