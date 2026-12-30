const ROLE_RULES = [
  [
    /\bqa\b|\bsdet\b|quality assurance|\btesting\b|\btester\b|\btest engineer\b/,
    'Quality Assurance & Testing',
  ],
  [
    /\bcyber\b|cybersecurity|security|penetration|ethical hack|\bsoc\b|\bcloud\b|\bdevops\b|\baws\b|\bazure\b|\bgcp\b|site reliability|\bsre\b|platform engineer|system admin|network|kubernetes|docker|database/,
    'Cloud, DevOps & Security',
  ],
  [
    /\bai\b|\bml\b|genai|machine learning|artificial intelligence|generative|deep learning|\bnlp\b|\bllm\b|computer vision|robotics/,
    'AI & Machine Learning',
  ],
  [
    /\bdata\b|data science|data scientist|business analyst|analytics|business intelligence|\bbi\b|quantitative research/,
    'Data Science & Analytics',
  ],
  [
    /rocket|propulsion|mechanical|electrical|electronics|embedded|\bvlsi\b|\bcivil\b|production|manufacturing|aerospace|automotive|hardware|instrumentation|core engineer/,
    'Hardware & Core Engineering',
  ],
  [
    /ui\/ux|\bui\b|\bux\b|\bdesign\b|designer|graphic|product manager|product owner|project manager|program manager|scrum|video edit|creative/,
    'Design & Product',
  ],
  [
    /\bhr\b|human resource|recruit|talent acquisition|finance|financial|account|audit|tax|\brisk\b|trading|investment|banking|operations|\bops\b|category|supply chain|procurement|admin|customer support|customer service/,
    'Business & Operations',
  ],
  [
    /marketing|sales|business development|growth|\bgtm\b|pre-sales|presales|campaign|digital marketing|\bseo\b|content|social media|brand|customer success/,
    'Marketing & Sales',
  ],
  [
    /software|developer|engineer|engineering|full stack|fullstack|frontend|front end|backend|back end|\bweb\b|application|mern|mean|react|node|java|python|javascript|typescript|mobile|android|\bios\b|flutter|php|wordpress|salesforce|\bgame\b|\bxr\b|technology|\bit\b/,
    'Software Development',
  ],
]

const OTHER_ROLE = 'Other Roles'

function matchRole(text) {
  if (!text) return null
  for (const [pattern, role] of ROLE_RULES) {
    if (pattern.test(text)) return role
  }
  return null
}

export function classifyJobRole(job) {
  const title = String(job?.title || '').toLowerCase()
  const titleRole = matchRole(title)
  if (titleRole) return titleRole

  const searches = Array.isArray(job?.matched_searches)
    ? job.matched_searches.join(' ').toLowerCase()
    : ''
  return matchRole(searches) || OTHER_ROLE
}
