import Icon from './Icon.jsx'
import { avatarColors, formatRelativeTime, initials } from '../lib/api.js'
import { useBookmarks } from '../context/BookmarkContext.jsx'
import { useNow } from '../lib/useNow.js'

export default function JobCard({ job, onOpen, index = 0 }) {
  const now = useNow()
  const { has, toggle } = useBookmarks()
  const saved = has(job._id)
  const postedAt = job.posted_at ? new Date(job.posted_at).getTime() : NaN
  const ageHours = Number.isNaN(postedAt) ? null : (now - postedAt) / 3600000
  const fresh = ageHours != null && ageHours >= 0 && ageHours <= 3
  const postedLabel = formatRelativeTime(job.posted_at, now) || job.posted_time || '—'
  const searches = job.matched_searches || []

  return (
    <article className="job-card" style={{ '--delay': `${Math.min(index, 8) * 45}ms` }}>
      <div className="job-card__top">
        <span className="job-avatar" style={avatarColors(job.company)}>
          {initials(job.company)}
        </span>
        <div className="job-card__top-actions">
          <span
            className={`posted-pill ${fresh ? 'posted-pill--fresh' : ''}`}
            title={job.posted_at_approx || job.posted_at || ''}
          >
            <Icon name="clock" size={13} /> {postedLabel}
          </span>
          <button
            type="button"
            className={`bookmark-btn ${saved ? 'is-saved' : ''}`}
            onClick={(event) => {
              event.stopPropagation()
              toggle(job).catch(() => {})
            }}
            aria-pressed={saved}
            aria-label={saved ? 'Remove bookmark' : 'Bookmark job'}
            title={saved ? 'Remove bookmark' : 'Bookmark job'}
          >
            <Icon name={saved ? 'bookmarkFilled' : 'bookmark'} size={16} />
          </button>
        </div>
      </div>

      <h3 className="job-card__title">{job.title}</h3>
      <p className="job-card__company">{job.company}</p>

      <p className="job-meta">
        <Icon name="mapPin" size={14} />
        <span>{job.location || 'Location not listed'}</span>
      </p>

      {searches.length ? (
        <div className="tag-row job-card__tags">
          {searches.slice(0, 2).map((tag) => (
            <span className="tag" key={tag} title={tag}>
              <span className="tag__text">{tag}</span>
            </span>
          ))}
          {searches.length > 2 ? (
            <span className="tag tag--muted" title={`${searches.length - 2} more tracks`}>
              +{searches.length - 2}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="job-card__foot">
        <span className="evidence-badge">
          <Icon name="calendar" size={13} /> {job.posted_date_approx || 'Date unknown'}
        </span>
        <button className="btn btn--soft btn--sm" onClick={() => onOpen(job)}>
          Details <Icon name="chevronRight" size={15} />
        </button>
      </div>
    </article>
  )
}
