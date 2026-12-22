import { useEffect, useState } from 'react'
import './App.css'
import BrandLogo from './components/BrandLogo.jsx'
import Dashboard from './components/Dashboard.jsx'
import Alert from './components/ui/Alert.jsx'
import Button from './components/ui/Button.jsx'
import Footer from './components/ui/Footer.jsx'
import Input from './components/ui/Input.jsx'
import Spinner from './components/ui/Spinner.jsx'
import {
  getSession,
  login,
  logout,
  register,
} from './services/authService.js'
import {
  claimWorkspace,
  clearWorkspace,
  getWorkspaceOwner,
} from './services/workspaceStorage.js'

function getNameFromEmail(email) {
  const emailName = email.trim().split('@')[0].split(/[._+-]/)[0]

  if (!emailName) return email.trim()

  return `${emailName.charAt(0).toUpperCase()}${emailName.slice(1)}`
}

function getDisplayName(user) {
  return user.full_name?.trim() || getNameFromEmail(user.email || '')
}

function getRoleLabel(role) {
  return role?.toLowerCase() === 'exporter' ? 'Exporter' : 'Importer'
}

const FULL_NAME_MAX_LENGTH = 100
const COMPANY_NAME_MAX_LENGTH = 150

function App() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('Importer')
  const [rememberMe, setRememberMe] = useState(false)
  const [page, setPage] = useState('auth')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [userName, setUserName] = useState('')
  const [storageOwner, setStorageOwner] = useState('')
  const [registrationMessage, setRegistrationMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const isLogin = mode === 'login'
  const isExporterSignup = !isLogin && role === 'Exporter'

  function validateRegistration(trimmedFullName, trimmedCompanyName) {
    const errors = {}

    if (!trimmedFullName) {
      errors.fullName = 'Full name is required.'
    } else if (trimmedFullName.length > FULL_NAME_MAX_LENGTH) {
      errors.fullName = `Full name must be ${FULL_NAME_MAX_LENGTH} characters or fewer.`
    }

    if (isExporterSignup) {
      if (!trimmedCompanyName) {
        errors.companyName = 'Company name is required for exporters.'
      } else if (trimmedCompanyName.length > COMPANY_NAME_MAX_LENGTH) {
        errors.companyName = `Company name must be ${COMPANY_NAME_MAX_LENGTH} characters or fewer.`
      }
    }

    return errors
  }

  function showDashboard(user) {
    // The saved page and comparison (sessionStorage) belong to one user:
    // anything left by a different user is removed before it can be shown.
    const owner = getWorkspaceOwner(user)
    claimWorkspace(owner)
    setStorageOwner(owner)
    setUserName(getDisplayName(user))
    setRole(getRoleLabel(user.role))
    setPage('dashboard')
  }

  // Restore a signed-in user after a refresh or in a new tab. The Django
  // session cookie is HttpOnly, so only the server can say whether it is
  // still valid; nothing about the session is kept in browser storage
  // (sessionStorage keeps only the saved page and comparison selection).
  useEffect(() => {
    let cancelled = false

    getSession()
      .then((user) => {
        if (cancelled) return
        if (user) {
          showDashboard(user)
        } else {
          clearWorkspace()
        }
      })
      .catch(() => {
        // Server unreachable: fall back to the sign-in page.
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()

    setErrorMessage('')
    setRegistrationMessage('')

    const submittedEmail = email.trim()
    const submittedFullName = fullName.trim()
    const submittedCompanyName = companyName.trim()

    if (!isLogin) {
      const errors = validateRegistration(
        submittedFullName,
        submittedCompanyName
      )
      setFieldErrors(errors)

      if (Object.keys(errors).length > 0) return
    } else {
      setFieldErrors({})
    }

    setIsSubmitting(true)

    try {
      if (isLogin) {
        const response = await login({
          email: submittedEmail,
          password,
          role,
          rememberMe,
        })

        setPassword('')
        showDashboard({ email: submittedEmail, role, ...response })
      } else {
        await register({
          fullName: submittedFullName,
          companyName: submittedCompanyName,
          email: submittedEmail,
          password,
          role,
        })

        setPassword('')
        setFullName('')
        setCompanyName('')
        setRegistrationMessage(
          'Account created successfully. Sign in to continue.'
        )
        setMode('login')
      }
    } catch (error) {
      // Field errors are shown under their fields; any other error (such
      // as a duplicate email) is shown as well, never hidden by them.
      const backendFieldErrors = error.fieldErrors || {}
      const hasFieldErrors = Object.keys(backendFieldErrors).length > 0
      const generalMessage = hasFieldErrors
        ? error.generalMessage
        : error.message

      if (hasFieldErrors) setFieldErrors(backendFieldErrors)
      if (generalMessage || !hasFieldErrors) {
        setErrorMessage(
          generalMessage || 'Something went wrong. Please try again.'
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Clear everything the signed-in user left in memory. Dashboard state
  // (search, open RFQs, drafts) is discarded when the Dashboard unmounts.
  function clearSessionState() {
    setMode('login')
    setRole('Importer')
    setRememberMe(false)
    setEmail('')
    setPassword('')
    setFullName('')
    setCompanyName('')
    setFieldErrors({})
    setUserName('')
    setStorageOwner('')
    setRegistrationMessage('')
    setErrorMessage('')
    setLogoutError('')
    setPage('auth')
  }

  async function handleLogout() {
    if (isSigningOut) return

    setIsSigningOut(true)
    setLogoutError('')

    try {
      // End the session on the server first: if that fails the session
      // cookie is still valid, so the user must not be shown as signed out.
      await logout()
      clearWorkspace()
      clearSessionState()
    } catch {
      setLogoutError(
        'We could not sign you out. Check your connection and try again.'
      )
    } finally {
      setIsSigningOut(false)
    }
  }

  function changeRole(nextRole) {
    if (nextRole === role) return

    setRole(nextRole)
    setFieldErrors({})
    setErrorMessage('')
  }

  function switchMode(nextMode) {
    if (isSubmitting) return

    setMode(nextMode)
    setFieldErrors({})
    setErrorMessage('')
    setRegistrationMessage('')
  }

  if (isCheckingSession) {
    return (
      <div className="session-check">
        <Spinner label="Checking your session" />
      </div>
    )
  }

  if (page === 'dashboard') {
    return (
      <Dashboard
        role={role}
        userName={userName}
        onLogout={handleLogout}
        isSigningOut={isSigningOut}
        logoutError={logoutError}
        storageOwner={storageOwner}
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
                maxLength={FULL_NAME_MAX_LENGTH}
                error={fieldErrors.fullName}
                required
              />
            )}

            {isExporterSignup && (
              <Input
                id="company-name"
                name="companyName"
                label="Company Name"
                placeholder="Your company name"
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                maxLength={COMPANY_NAME_MAX_LENGTH}
                error={fieldErrors.companyName}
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
                  onClick={() => changeRole(option)}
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