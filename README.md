# BIXSO Academy OS

Run a course where AI can give feedback but only people can say a learner has met the standard. It is for mentors, small training providers and study groups who want learning records that hold up when someone asks how a result was decided.

- **Four levels of evidence.** Work starts as self-practice, can gain AI feedback and a peer review, and is verified only by the mentor or an admin. AI feedback never sets an outcome, and a peer review never counts as achieved.
- **Nobody verifies their own work,** even a mentor who is also an admin, and learners cannot review themselves.
- **A rubric decides the outcome.** With a rubric, the mentor gives a score and the pass mark decides met or not met. Rubrics are checked; criteria that do not add up to the scale only raise a warning.
- **Attempts are kept.** A new attempt starts again from self-practice and keeps the history. The same attempt is recorded once.
- **Enrolment follows the course.** Free open courses enrol at once, approval courses wait for the mentor, and paid courses wait until the mentor records a payment reference. Rejecting or removing a learner needs a reason.

The software is provided under the MIT license. Nothing in that license or in this repository excludes, restricts or modifies any right or remedy you have under the Australian Consumer Law, or any other law, that cannot lawfully be excluded.

## Try it

Use Node.js 22 or later. There are no dependencies to install.

```sh
npm test
npm run demo
```

The demo runs a fictional bookkeeping course, including the steps the record refuses.

Run your own course from the command line. Courses are saved in `.academy-os/<id>.json` in the current folder.

```sh
node bin/academyos.js new books --title "Bookkeeping basics" --mentor Minh --mode approval
node bin/academyos.js enrol books Lan
node bin/academyos.js decide books Lan approve --as Minh
node bin/academyos.js submit books Lan "Week 1" --text "Workings"
node bin/academyos.js verify books <evidence-id> --outcome met --as Minh
node bin/academyos.js help
```

## Limits of this preview

- One computer, one file per course, with no accounts, lessons, file uploads or payments. `--as` is typed, not authenticated.
- The AI step records feedback you pass in; this software does not call any AI service.
- A verified outcome is a record of the mentor's decision. It is not an accredited qualification.
- Use fictional learners. Do not put real names, grades or student work in this preview or in issues.

## Use it as a library

```js
import { createCourse, requestEnrolment, submit, verify } from './src/evidence.js'
```

Every function returns a new course and leaves the previous one unchanged.

## Help shape it

Open an [issue](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Academy-OS/issues) if a rule does not match how you assess learners. See [CONTRIBUTING](CONTRIBUTING.md) and the [security policy](SECURITY.md).

## License

[MIT](LICENSE) · Copyright (c) 2026 Thanh Dao Pty Ltd. See [docs/PROVENANCE.md](docs/PROVENANCE.md).
