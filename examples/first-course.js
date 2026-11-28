// A fictional bookkeeping course: enrolment, AI feedback, peer review and mentor verification.
import * as c from '../src/evidence.js'

const say = (s) => console.log(s)
const refused = (fn) => { try { fn(); say('  (unexpectedly allowed)') } catch (e) { say(`  refused: ${e.code}`) } }

let course = c.createCourse({
  title: 'Bookkeeping basics', mentor: 'Minh', enrolmentMode: 'approval',
  rubric: { scaleMax: 10, passingScore: 6, criteria: [{ label: 'Accuracy', max: 6 }, { label: 'Clarity', max: 4 }] },
})
course = c.requestEnrolment(c.requestEnrolment(course, 'Lan'), 'Tuan')
say('Lan tries to approve herself:')
refused(() => c.decideEnrolment(course, 'Lan', 'approve', { as: 'Lan' }))
course = c.decideEnrolment(c.decideEnrolment(course, 'Lan', 'approve', { as: 'Minh' }), 'Tuan', 'approve', { as: 'Minh' })

const task = 'Reconcile a bank statement'
const id = c.evidenceId('Lan', task)
course = c.submit(course, { learner: 'Lan', task, artifact: { text: 'Workings attached' } })
course = c.aiReview(course, id, { confidence: 'high', proposedScore: 9, note: 'Two entries look duplicated' })
say(`After AI feedback: ${course.evidence[id].level}, outcome ${course.evidence[id].outcome}`)
course = c.peerReview(course, id, { reviewer: 'Tuan', decision: 'accepted' })
say(`After peer review: ${course.evidence[id].level}; achieved: ${c.achieved(course.evidence[id])}`)

say('Tuan, a peer, tries to verify:')
refused(() => c.verify(course, id, { as: 'Tuan', score: 9 }))
course = c.verify(course, id, { as: 'Minh', score: 5, note: 'Duplicates still in the final balance' })
say(`Mentor verified: ${course.evidence[id].outcome}`)

course = c.submit(course, { learner: 'Lan', task, attempt: 2, artifact: { text: 'Duplicates removed' } })
say(`Second attempt starts at ${course.evidence[id].level}`)
course = c.verify(course, id, { as: 'Minh', score: 8 })
say(`Mentor verified attempt 2: ${course.evidence[id].outcome}; achieved: ${c.achieved(course.evidence[id])}`)
say(`Progress: ${JSON.stringify(c.progress(course, 'Lan'))}`)
