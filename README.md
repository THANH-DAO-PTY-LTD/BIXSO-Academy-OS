# BIXSO Academy OS

![BIXSO Academy OS: real demo output of BIXSO Academy OS with fictional data](docs/media/bixso-academy-os.png)

Run a course where AI can give feedback but only people can say a learner has met the standard. It is for mentors, small training providers and study groups who want learning records that hold up when someone asks how a result was decided.

- **Four levels of evidence.** Work starts as self-practice, can gain AI feedback and a peer review, and is verified only by the mentor or an admin. AI feedback never sets an outcome, and a peer review never counts as achieved.
- **Nobody verifies their own work,** even a mentor who is also an admin, and learners cannot review themselves.
- **A rubric decides the outcome.** With a rubric, the mentor gives a score and the pass mark decides met or not met. Rubrics are checked; criteria that do not add up to the scale only raise a warning.
- **Attempts are kept.** A new attempt starts again from self-practice and keeps the history. The same attempt is recorded once.
- **Enrolment follows the course.** Free open courses enrol at once, approval courses wait for the mentor, and paid courses wait until the mentor records a payment reference. Rejecting or removing a learner needs a reason.

The software is provided under the MIT license. Nothing in that license or in this repository excludes, restricts or modifies any right or remedy you have under the Australian Consumer Law, or any other law, that cannot lawfully be excluded.

## Who it's for

- **Builders:** developers of learning platforms, bootcamps or assessment tools can use the evidence levels, rubric checks and enrolment rules, including the guarantee that AI never verifies.
- **Mentors and trainers:** tell us how you decide that someone has met the standard.

<!-- bixso-os-origin:start -->
## Where this comes from

These rules come from **[BIXSO Academy](https://bixso-academy.web.app)**, a learning platform with mentors and practice that BIXSO builds and runs. This repository is the open concept and a lite reference implementation of its rules: plain functions, local files and no accounts. The product adds what a real service needs, such as accounts, hosting and support, and it is still being built.

Ideas and changes made here are reviewed for BIXSO Academy as well. See this project's [roadmap](docs/ROADMAP.md) and [how BIXSO OS is run](https://github.com/THANH-DAO-PTY-LTD/.github/blob/main/GOVERNANCE.md).
<!-- bixso-os-origin:end -->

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

<!-- bixso-os-family:start -->
## BIXSO OS family

Small, local-first, MIT-licensed tools for running real work, each built from the rules of a BIXSO product.

| Project | What it does |
| --- | --- |
| [BIXSO Service OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Service-OS) | Run a one-person service business: Company, Flow and Work in a local web app. |
| [BIXSO Sourcing OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Sourcing-OS) | B2B sourcing workflows from RFQ to delivered order, with a receipt for every step. |
| [BIXSO Consulting OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Consulting-OS) | An evidence-first record of a consulting engagement. |
| [BIXSO Construction OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Construction-OS) | An outdoor or landscape job from site survey to handover. |
| [BIXSO Paperwork OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Paperwork-OS) | One shared record of a paperwork matter between a client and their professionals. |
| [BIXSO Travel OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Travel-OS) | Trip plans where every suggestion explains itself, plus traveller-host meetups. |
| [BIXSO Sport OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Sport-OS) | Community pickup games with a fair waitlist, check-in and results. |
| [BIXSO Social OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Social-OS) | Connections and a trust ledger that moves only on independent receipts. |
| [BIXSO Academy OS](https://github.com/THANH-DAO-PTY-LTD/BIXSO-Academy-OS) (this project) | Learning evidence where AI gives feedback and people verify. |

Release news, questions and ideas: [r/BIXSO](https://www.reddit.com/r/BIXSO/).

## Work with BIXSO

Want this set up for your business, or shaped around how your team actually works? BIXSO provides business workflow advisory and implementation. See [bixso.ai](https://bixso.ai/?utm_source=github&utm_medium=readme&utm_campaign=bixso-os&utm_content=academy-os).
<!-- bixso-os-family:end -->

## License

[MIT](LICENSE) · Copyright (c) 2026 Thanh Dao Pty Ltd. See [docs/PROVENANCE.md](docs/PROVENANCE.md).

BIXSO and the BIXSO logo are trademarks of Thanh Dao Pty Ltd. The MIT license covers the code, not the names or logo; see [TRADEMARKS.md](TRADEMARKS.md).
