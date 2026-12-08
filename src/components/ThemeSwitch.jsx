import Icon from './Icon.jsx'
import { THEMES, useTheme } from '../context/ThemeContext.jsx'

export default function ThemeSwitch({ compact = false, className = '' }) {
  const { theme, setTheme } = useTheme()

  return (
    <div
      className={`theme-switch ${compact ? 'theme-switch--compact' : ''} ${className}`.trim()}
      role="group"
      aria-label="Theme"
    >
      <span className="theme-switch__title">
        <Icon name="sparkles" size={13} />
        {compact ? null : 'Theme'}
      </span>
      <div className="theme-switch__options">
        {THEMES.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`theme-switch__btn ${theme === option.id ? 'is-active' : ''}`}
            onClick={() => setTheme(option.id)}
            aria-pressed={theme === option.id}
            title={`${option.index} · ${option.label} — ${option.caption}`}
          >
            <span className="theme-switch__index">{option.index}</span>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
