#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import * as c from '../src/evidence.js'
import { fileStore, run } from './cli-kit.js'

const HELP = `Academy OS: learning evidence where AI gives feedback and people verify

Usage
  academyos new <course> --title T --mentor NAME [--mode open|approval] [--price N] [--rubric rubric.json]
  academyos enrol <course> <learner>
  academyos pay <course> <learner> --reference R --as MENTOR
  academyos decide <course> <learner> approve|reject|remove [--reason T] --as MENTOR
  academyos submit <course> <learner> <task> [--attempt N] [--text T] [--link URL]
  academyos ai <course> <evidence-id> [--confidence high|medium|low] [--score N]
  academyos peer <course> <evidence-id> accepted|returned --as LEARNER
  academyos verify <course> <evidence-id> (--score N | --outcome met|not_met) --as MENTOR
  academyos progress <course> <learner>
  academyos show <course>

Courses are saved in .academy-os/<course>.json (or ACADEMYOS_HOME). Use fictional learners.`

const store = fileStore('ACADEMYOS_HOME', '.academy-os')

run((a) => {
  const [cmd, id, x, y] = a._
  if (!cmd || cmd === 'help') return HELP
  if (cmd === 'new') {
    if (store.exists(id)) throw new Error(`Course ${id} already exists`)
    const rubric = a.rubric ? JSON.parse(readFileSync(a.rubric, 'utf8')) : null
    const course = c.createCourse({ title: a.title, mentor: a.mentor, enrolmentMode: a.mode || 'open', priceAud: a.price ?? 0, rubric })
    store.save(id, course)
    return [`Created course ${id}`, ...course.rubricWarnings.map((w) => `Warning: ${w}`)].join('\n')
  }
  let course = store.load(id, `Run academyos new ${id}`)
  const save = (msg) => { store.save(id, course); return msg }
  switch (cmd) {
    case 'enrol': course = c.requestEnrolment(course, x); return save(`${x}: ${course.enrolments[x.toLowerCase()].status}`)
    case 'pay': course = c.recordPayment(course, x, { as: a.as, reference: a.reference }); return save(`${x}: ${course.enrolments[x.toLowerCase()].status}`)
    case 'decide': course = c.decideEnrolment(course, x, y, { as: a.as, reason: a.reason }); return save(`${x}: ${course.enrolments[x.toLowerCase()].status}`)
    case 'submit': {
      course = c.submit(course, { learner: x, task: y, attempt: a.attempt ?? 1, artifact: { text: a.text, link: a.link } })
      return save(`Evidence ${c.evidenceId(x, y)}: ${course.evidence[c.evidenceId(x, y)].level}`)
    }
    case 'ai': course = c.aiReview(course, x, { confidence: a.confidence, proposedScore: a.score ?? null }); return save(`${x}: ${course.evidence[x].level}`)
    case 'peer': course = c.peerReview(course, x, { reviewer: a.as, decision: y }); return save(`${x}: ${course.evidence[x].level}`)
    case 'verify': course = c.verify(course, x, { as: a.as, score: a.score ?? null, outcome: a.outcome ?? null }); return save(`${x}: verified, ${course.evidence[x].outcome}`)
    case 'progress': { const p = c.progress(course, x); return `${p.learner}: ${p.achieved}/${p.tasks} achieved · ${Object.entries(p.byLevel).map(([k, v]) => `${k} ${v}`).join(' · ')}` }
    case 'show':
      return [
        `${course.title} · mentor ${course.mentor} · ${course.enrolmentMode}${course.priceAud ? ` · A$${course.priceAud}` : ' · free'}`,
        ...Object.values(course.enrolments).map((e) => `  ${e.learner}: ${e.status}`),
        ...Object.values(course.evidence).map((r) => `  ${r.id} ${r.learner} "${r.task}" attempt ${r.attempt}: ${r.level}${r.outcome ? ` (${r.outcome})` : ''}`),
      ].join('\n')
  }
  throw new Error(`Unknown command ${cmd}. Run academyos help`)
})
