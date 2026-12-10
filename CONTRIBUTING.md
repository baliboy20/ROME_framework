# Contributing to the ROME Framework

ROME is maintained by one person, William Paulton. Contributions are welcome,
and the process below is deliberately short.

## Before you start

Open an issue describing the change before writing code or documents. Most of
ROME is a structured document set; a change to one document usually implies
changes to the lexicon, the ontology, or the UID registry, and it is cheaper to
agree the shape first.

## Licensing of contributions

By submitting a contribution you agree to two things:

1. **Your contribution is licensed under the Apache License 2.0**, the same
   licence as the rest of this repository. See [LICENSE](LICENSE).
2. **You grant William Paulton the right to relicense your contribution**,
   including under a commercial or proprietary licence, and to sublicense it,
   without further permission from you or any payment to you. You keep the
   copyright in what you wrote; this is an additional, perpetual, irrevocable,
   worldwide licence granted alongside the Apache 2.0 grant.

Point 2 exists so the project can later be dual-licensed or sold without having
to trace and re-obtain permission from every past contributor. If you cannot
grant it, do not submit a contribution; open an issue instead and the change can
be reimplemented independently.

## Sign your commits (DCO)

Every commit must carry a `Signed-off-by` line. Git adds it for you:

```
git commit -s -m "your message"
```

This produces a trailer of the form:

```
Signed-off-by: Your Name <your.email@example.com>
```

Use your real name and a real email address. The sign-off certifies the
Developer Certificate of Origin 1.1, reproduced in full below. Pull requests
with unsigned commits will be asked to amend before review
(`git rebase --signoff`).

### Developer Certificate of Origin 1.1

```
Developer Certificate of Origin
Version 1.1

Copyright (C) 2004, 2006 The Linux Foundation and its contributors.

Everyone is permitted to copy and distribute verbatim copies of this
license document, but changing it is not allowed.


Developer's Certificate of Origin 1.1

By making a contribution to this project, I certify that:

(a) The contribution was created in whole or in part by me and I
    have the right to submit it under the open source license
    indicated in the file; or

(b) The contribution is based upon previous work that, to the best
    of my knowledge, is covered under an appropriate open source
    license and I have the right under that license to submit that
    work with modifications, whether created in whole or in part
    by me, under the same open source license (unless I am
    permitted to submit under a different license), as indicated
    in the file; or

(c) The contribution was provided directly to me by some other
    person who certified (a), (b) or (c) and I have not modified
    it.

(d) I understand and agree that this project and the contribution
    are public and that a record of the contribution (including all
    personal information I submit with it, including my sign-off) is
    maintained indefinitely and may be redistributed consistent with
    this project or the open source license(s) involved.
```

## House style for framework documents

ROME documents are written for interpretation by language models as well as by
people. Follow the conventions already in the repository:

- Every document carries a stable UID and a revision history table at the
  bottom, with ISO 8601 dates.
- Terse, high-signal prose. No filler, no decorative commentary.
- Use terms as the lexicon defines them
  (`ROME/rome-core/docs/foundation/lexicon.md`). If you need a new term, define
  it there in the same change.

## Submitting

Fork, branch, commit with `-s`, open a pull request against `main`. Describe
what the change does and which documents or UIDs it touches.
