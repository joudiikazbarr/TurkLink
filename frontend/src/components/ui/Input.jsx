import { useId } from 'react'
import './Input.css'

function Input({
  'aria-describedby': ariaDescribedBy,
  className = '',
  disabled = false,
  error,
  id,
  inputClassName = '',
  label,
  type = 'text',
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const errorId = `${inputId}-error`
  const describedBy = [ariaDescribedBy, error ? errorId : ''].filter(Boolean).join(' ') || undefined
  const wrapperClassName = ['ui-input', className].filter(Boolean).join(' ')
  const controlClassName = ['ui-input__control', inputClassName].filter(Boolean).join(' ')

  return (
    <div className={wrapperClassName}>
      {label && <label htmlFor={inputId}>{label}</label>}
      <input
        {...props}
        id={inputId}
        type={type}
        disabled={disabled}
        className={controlClassName}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {error && <span className="ui-input__error" id={errorId}>{error}</span>}
    </div>
  )
}

export default Input
