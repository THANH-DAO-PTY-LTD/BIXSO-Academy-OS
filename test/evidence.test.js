import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import * as c from '../src/evidence.js'

const code = (x) => (e) => e.code === x
const rubric = { scaleMax: 10, passingScore: 6, criteria: [{ label: 'Accuracy', max: 6 }, { label: 'Clarity', max: 4 }] }
const course = () => c.requestEnrolment(c.requestEnrolment(c.createCourse({ title: 'Bookkeeping basics', mentor: 'Minh', rubric }), 'Lan'), 'Tuan')

test('rubrics are checked and mismatched totals only warn', () => {
  assert.throws(() => c.validateRubric({ scaleMax: 0, criteria: [{ label: 'a', max: 1 }] }), code('RUBRIC_INVALID'))
  assert.throws(() => c.validateRubric({ scaleMax: 10, criteria: [{ label: 'Clarity', max: 5 }, { label: 'clarity', max: 5 }] }), code('RUBRIC_INVALID'))
  const r = c.validateRubric({ scaleMax: 10, criteria: [{ label: 'Độ chính xác', max: 4 }] })
  assert.equal(r.rubric.criteria[0].key, 'do_chinh_xac')
  assert.deepEqual(r.warnings, ['Criteria add up to 4, not the scale of 10'])
})

test('enrolment follows the course mode and payment', () => {
  const open = course()
  assert.equal(open.enrolments.lan.status, 'enrolled')
  assert.throws(() => c.requestEnrolment(open, 'Minh'), code('MENTOR_CANNOT_ENROL'))
  let gated = c.requestEnrolment(c.createCourse({ title: 'Mentoring', mentor: 'Minh', enrolmentMode: 'approval' }), 'Lan')
  assert.equal(gated.enrolments.lan.status, 'pending')
  assert.throws(() => c.decideEnrolment(gated, 'Lan', 'approve', { as: 'Lan' }), code('MENTOR_ONLY'))
  assert.throws(() => c.decideEnrolment(gated, 'Lan', 'reject', { as: 'Minh' }), code('REASON_REQUIRED'))
  gated = c.decideEnrolment(gated, 'Lan', 'approve', { as: 'Minh' })
  assert.equal(gated.enrolments.lan.status, 'enrolled')
  let paid = c.requestEnrolment(c.createCourse({ title: 'Paid', mentor: 'Minh', priceAud: 49 }), 'Lan')
  assert.equal(paid.enrolments.lan.status, 'awaiting_payment')
  assert.throws(() => c.submit(paid, { learner: 'Lan', task: 'Week 1' }), code('NOT_ENROLLED'))
  assert.throws(() => c.recordPayment(paid, 'Lan', { as: 'Minh', reference: ' ' }), code('REFERENCE_REQUIRED'))
  paid = c.recordPayment(paid, 'Lan', { as: 'Minh', reference: 'INV-001' })
  assert.equal(paid.enrolments.lan.status, 'enrolled')
})

test('AI and peers move evidence up but never verify it', () => {
  let k = c.submit(course(), { learner: 'Lan', task: 'Reconcile a bank statement', artifact: { text: 'My workings' } })
  const id = c.evidenceId('Lan', 'Reconcile a bank statement')
  k = c.aiReview(k, id, { confidence: 'high', proposedScore: 9 })
  assert.equal(k.evidence[id].level, 'ai_reviewed')
  assert.equal(k.evidence[id].outcome, null)
  assert.throws(() => c.peerReview(k, id, { reviewer: 'Lan', decision: 'accepted' }), code('SELF_REVIEW'))
  assert.throws(() => c.peerReview(k, id, { reviewer: 'Stranger', decision: 'accepted' }), code('PEER_NOT_ENROLLED'))
  k = c.peerReview(k, id, { reviewer: 'Tuan', decision: 'accepted' })
  assert.equal(k.evidence[id].level, 'peer_reviewed')
  assert.equal(c.achieved(k.evidence[id]), false)
  assert.throws(() => c.verify(k, id, { as: 'Tuan', score: 9 }), code('MENTOR_ONLY'))
})

test('the mentor verifies against the rubric, and a new attempt starts over', () => {
  let k = c.submit(course(), { learner: 'Lan', task: 'Week 1' })
  const id = c.evidenceId('Lan', 'Week 1')
  assert.throws(() => c.verify(k, id, { as: 'Minh', score: 11 }), code('SCORE_INVALID'))
  k = c.verify(k, id, { as: 'Minh', score: 5 })
  assert.equal(k.evidence[id].outcome, 'not_met')
  assert.equal(c.submit(k, { learner: 'Lan', task: 'Week 1', attempt: 1 }), k, 'the same attempt is not recorded twice')
  k = c.submit(k, { learner: 'Lan', task: 'Week 1', attempt: 2 })
  assert.equal(k.evidence[id].level, 'self_practice')
  assert.equal(k.evidence[id].history.length, 3)
  k = c.verify(k, id, { as: 'Minh', score: 8 })
  assert.ok(c.achieved(k.evidence[id]))
  assert.deepEqual(c.progress(k, 'Lan'), { learner: 'lan', tasks: 1, achieved: 1, byLevel: { self_practice: 0, ai_reviewed: 0, peer_reviewed: 0, verified: 1 } })
})

test('a mentor who is also an admin still cannot verify their own work', () => {
  let k = c.createCourse({ title: 'Peer teaching', mentor: 'Minh', admins: ['Lan'] })
  k = c.requestEnrolment(k, 'Lan')
  k = c.submit(k, { learner: 'Lan', task: 'Lesson plan' })
  assert.throws(() => c.verify(k, c.evidenceId('Lan', 'Lesson plan'), { as: 'Lan', outcome: 'met' }), code('SELF_VERIFY'))
})

test('CLI runs a course from enrolment to verified evidence', () => {
  const dir = mkdtempSync(join(tmpdir(), 'academy-os-'))
  const env = { ...process.env, ACADEMYOS_HOME: dir }
  const bin = fileURLToPath(new URL('../bin/academyos.js', import.meta.url))
  const cli = (...args) => execFileSync(process.execPath, [bin, ...args], { env, encoding: 'utf8' })
  writeFileSync(join(dir, 'rubric.json'), JSON.stringify(rubric))
  cli('new', 'books', '--title', 'Bookkeeping basics', '--mentor', 'Minh', '--mode', 'approval', '--rubric', join(dir, 'rubric.json'))
  assert.match(cli('enrol', 'books', 'Lan'), /pending/)
  cli('decide', 'books', 'Lan', 'approve', '--as', 'Minh')
  const id = cli('submit', 'books', 'Lan', 'Week 1', '--text', 'Workings').match(/ev_[0-9a-f]+/)[0]
  cli('ai', 'books', id, '--confidence', 'high', '--score', '9')
  assert.throws(() => cli('verify', 'books', id, '--score', '9', '--as', 'Lan'), (e) => /MENTOR_ONLY/.test(e.stderr))
  assert.match(cli('verify', 'books', id, '--score', '7', '--as', 'Minh'), /verified, met/)
  assert.match(cli('progress', 'books', 'Lan'), /1\/1 achieved/)
})
