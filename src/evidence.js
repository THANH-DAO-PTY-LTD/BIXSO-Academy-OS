// Academy OS: a course, its learners and their learning evidence.
// Evidence climbs self_practice → ai_reviewed → peer_reviewed → verified.
// AI never verifies, only the mentor or an admin verifies, and nobody verifies
// their own work. Every function returns a new course and leaves its input unchanged.
import { createHash } from 'node:crypto'

export const LEVELS = Object.freeze(['self_practice', 'ai_reviewed', 'peer_reviewed', 'verified'])
export const ENROLMENT_MODES = Object.freeze(['open', 'approval'])
export const MAX_CRITERIA = 12

export function academyError(code, message) {
  return Object.assign(new Error(message), { code })
}

const stamp = (at) => new Date(at ?? Date.now()).toISOString()
const rank = (level) => LEVELS.indexOf(level)
const norm = (v) => String(v ?? '').trim().toLowerCase()
const history = (rec, entry) => [...rec.history, entry].slice(-50)

// ---- rubric ------------------------------------------------------------------

export function validateRubric(rubric) {
  if (rubric == null) return { rubric: null, warnings: [] }
  const scaleMax = Number(rubric.scaleMax)
  if (!Number.isFinite(scaleMax) || scaleMax < 1 || scaleMax > 1000) throw academyError('RUBRIC_INVALID', 'scaleMax must be 1 to 1000')
  const passing = Number(rubric.passingScore ?? Math.ceil(scaleMax / 2))
  if (!Number.isFinite(passing) || passing < 0 || passing > scaleMax) throw academyError('RUBRIC_INVALID', 'passingScore must be between 0 and scaleMax')
  const list = Array.isArray(rubric.criteria) ? rubric.criteria : []
  if (list.length < 1 || list.length > MAX_CRITERIA) throw academyError('RUBRIC_INVALID', `A rubric has 1 to ${MAX_CRITERIA} criteria`)
  const keys = new Set()
  const criteria = list.map((c) => {
    const label = String(c?.label ?? '').trim()
    const max = Number(c?.max)
    if (!label) throw academyError('RUBRIC_INVALID', 'Every criterion needs a label')
    if (!Number.isFinite(max) || max <= 0) throw academyError('RUBRIC_INVALID', `Criterion "${label}" needs a positive max`)
    const key = String(c.key || label).toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'criterion'
    if (keys.has(key)) throw academyError('RUBRIC_INVALID', `Duplicate criterion key ${key}`)
    keys.add(key)
    return { key, label: label.slice(0, 80), max }
  })
  const sum = criteria.reduce((s, c) => s + c.max, 0)
  const warnings = sum === scaleMax ? [] : [`Criteria add up to ${sum}, not the scale of ${scaleMax}`]
  return { rubric: { scaleMax, passingScore: passing, criteria }, warnings }
}

// ---- course and enrolment ------------------------------------------------------

export function createCourse({ title, mentor, admins = [], enrolmentMode = 'open', priceAud = 0, rubric = null } = {}) {
  if (!String(title ?? '').trim()) throw academyError('TITLE_REQUIRED', 'Give the course a title')
  if (!norm(mentor)) throw academyError('MENTOR_REQUIRED', 'Name the mentor')
  if (!ENROLMENT_MODES.includes(enrolmentMode)) throw academyError('MODE_INVALID', `Use ${ENROLMENT_MODES.join(' or ')}`)
  const price = Number(priceAud)
  if (!Number.isFinite(price) || price < 0) throw academyError('PRICE_INVALID', 'Price is zero or more')
  const checked = validateRubric(rubric)
  return {
    format: 'academy-os/course@1',
    title: String(title).trim(),
    mentor: norm(mentor),
    admins: admins.map(norm),
    enrolmentMode,
    priceAud: price,
    rubric: checked.rubric,
    rubricWarnings: checked.warnings,
    enrolments: {},
    evidence: {},
  }
}

const canVerify = (course, who) => norm(who) === course.mentor || course.admins.includes(norm(who))
const enrolled = (course, learner) => course.enrolments[norm(learner)]?.status === 'enrolled'

function setEnrolment(course, learner, patch) {
  const key = norm(learner)
  return { ...course, enrolments: { ...course.enrolments, [key]: { ...(course.enrolments[key] || { learner: key }), ...patch } } }
}

// Free open courses enrol at once. Approval courses wait for the mentor.
// Paid courses wait for the mentor to record a payment reference.
export function requestEnrolment(course, learner, at) {
  const key = norm(learner)
  if (!key) throw academyError('LEARNER_REQUIRED', 'Name the learner')
  if (key === course.mentor) throw academyError('MENTOR_CANNOT_ENROL', 'The mentor cannot enrol in their own course')
  const current = course.enrolments[key]?.status
  if (current === 'enrolled' || current === 'pending' || current === 'awaiting_payment') throw academyError('ALREADY_REQUESTED', `${key} is already ${current}`)
  const status = course.priceAud > 0 ? 'awaiting_payment' : course.enrolmentMode === 'open' ? 'enrolled' : 'pending'
  return setEnrolment(course, key, { status, requestedAt: stamp(at) })
}

export function recordPayment(course, learner, { as, reference, at }) {
  if (!canVerify(course, as)) throw academyError('MENTOR_ONLY', 'Only the mentor or an admin records a payment')
  if (course.enrolments[norm(learner)]?.status !== 'awaiting_payment') throw academyError('NOT_AWAITING_PAYMENT', `${learner} is not waiting on payment`)
  if (!String(reference ?? '').trim()) throw academyError('REFERENCE_REQUIRED', 'Record the payment reference')
  const status = course.enrolmentMode === 'open' ? 'enrolled' : 'pending'
  return setEnrolment(course, learner, { status, payment: { reference: String(reference).trim(), by: norm(as), at: stamp(at) } })
}

export function decideEnrolment(course, learner, decision, { as, reason, at } = {}) {
  if (!canVerify(course, as)) throw academyError('MENTOR_ONLY', 'Only the mentor or an admin decides enrolment')
  const current = course.enrolments[norm(learner)]?.status
  if (decision === 'remove') {
    if (current !== 'enrolled') throw academyError('NOT_ENROLLED', `${learner} is not enrolled`)
    if (!String(reason ?? '').trim()) throw academyError('REASON_REQUIRED', 'Give the learner a reason')
    return setEnrolment(course, learner, { status: 'removed', reason: String(reason).trim(), decidedAt: stamp(at) })
  }
  if (current !== 'pending') throw academyError('NOT_PENDING', `${learner} has no pending request`)
  if (decision === 'reject' && !String(reason ?? '').trim()) throw academyError('REASON_REQUIRED', 'Give the learner a reason')
  if (!['approve', 'reject'].includes(decision)) throw academyError('DECISION_INVALID', 'Use approve, reject or remove')
  return setEnrolment(course, learner, { status: decision === 'approve' ? 'enrolled' : 'rejected', reason: reason || null, decidedAt: stamp(at) })
}

// ---- evidence ----------------------------------------------------------------

export const evidenceId = (learner, task) => 'ev_' + createHash('sha256').update(`${norm(learner)}:${String(task)}`).digest('hex').slice(0, 16)

function record(course, id) {
  const rec = course.evidence[id]
  if (!rec) throw academyError('EVIDENCE_NOT_FOUND', `No evidence ${id}`)
  return rec
}

const put = (course, rec) => ({ ...course, evidence: { ...course.evidence, [rec.id]: rec } })

export function submit(course, { learner, task, attempt = 1, artifact = {}, at }) {
  if (!enrolled(course, learner)) throw academyError('NOT_ENROLLED', `${learner} is not enrolled`)
  if (!String(task ?? '').trim()) throw academyError('TASK_REQUIRED', 'Name the task')
  const id = evidenceId(learner, task)
  const existing = course.evidence[id]
  const n = Math.max(1, Number(attempt) || 1)
  if (existing && n <= existing.attempt) return course // the same attempt is recorded once
  const time = stamp(at)
  const fresh = {
    id, learner: norm(learner), task: String(task).trim(), attempt: n, level: 'self_practice',
    artifact: { hasText: Boolean(String(artifact.text ?? '').trim()), hasLink: Boolean(String(artifact.link ?? '').trim()) },
    aiReview: null, peerReview: null, verification: null, outcome: null,
    history: existing ? history(existing, { level: 'self_practice', attempt: n, at: time }) : [{ level: 'self_practice', attempt: n, at: time }],
    createdAt: existing?.createdAt || time, updatedAt: time,
  }
  return put(course, fresh)
}

// AI feedback is recorded beside the work. It never sets an outcome and never lowers a human decision.
export function aiReview(course, id, { confidence = 'low', proposedScore = null, note = '', at } = {}) {
  const rec = record(course, id)
  const time = stamp(at)
  const review = { confidence: ['high', 'medium', 'low'].includes(confidence) ? confidence : 'low', proposedScore: proposedScore === null ? null : Number(proposedScore), note: String(note), at: time }
  const level = rank(rec.level) >= rank('ai_reviewed') ? rec.level : 'ai_reviewed'
  return put(course, { ...rec, level, aiReview: review, history: history(rec, { level: 'ai_reviewed', at: time }), updatedAt: time })
}

export function peerReview(course, id, { reviewer, decision, note = '', at } = {}) {
  const rec = record(course, id)
  if (norm(reviewer) === rec.learner) throw academyError('SELF_REVIEW', 'Learners cannot review their own work')
  if (!enrolled(course, reviewer)) throw academyError('PEER_NOT_ENROLLED', 'A peer reviewer must be enrolled in the course')
  if (!['accepted', 'returned'].includes(decision)) throw academyError('DECISION_INVALID', 'Use accepted or returned')
  const time = stamp(at)
  const level = decision === 'accepted' && rank(rec.level) < rank('peer_reviewed') ? 'peer_reviewed' : rec.level
  return put(course, { ...rec, level, peerReview: { reviewer: norm(reviewer), decision, note: String(note), at: time }, history: history(rec, { level: `peer_${decision}`, at: time }), updatedAt: time })
}

export function verify(course, id, { as, score = null, outcome = null, note = '', at } = {}) {
  const rec = record(course, id)
  if (!canVerify(course, as)) throw academyError('MENTOR_ONLY', 'Only the mentor or an admin can verify evidence')
  if (norm(as) === rec.learner) throw academyError('SELF_VERIFY', 'Nobody verifies their own work')
  let result = outcome
  if (course.rubric) {
    const s = Number(score)
    if (!Number.isFinite(s) || s < 0 || s > course.rubric.scaleMax) throw academyError('SCORE_INVALID', `Score must be 0 to ${course.rubric.scaleMax}`)
    result = s >= course.rubric.passingScore ? 'met' : 'not_met'
  }
  if (!['met', 'not_met'].includes(result)) throw academyError('OUTCOME_REQUIRED', 'Give an outcome of met or not_met')
  const time = stamp(at)
  return put(course, { ...rec, level: 'verified', outcome: result, verification: { by: norm(as), score: score === null ? null : Number(score), note: String(note), at: time }, history: history(rec, { level: 'verified', outcome: result, at: time }), updatedAt: time })
}

export const achieved = (rec) => rec.level === 'verified' && rec.outcome === 'met'

export function progress(course, learner) {
  const mine = Object.values(course.evidence).filter((r) => r.learner === norm(learner))
  const by = Object.fromEntries(LEVELS.map((l) => [l, mine.filter((r) => r.level === l).length]))
  return { learner: norm(learner), tasks: mine.length, achieved: mine.filter(achieved).length, byLevel: by }
}
