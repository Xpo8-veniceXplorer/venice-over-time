# Contributing to Venice Over Time

Venice Over Time is an open atlas of Venice from 421 to today. Every building, canal and landmark in it rests on dated sources, and anyone can help make it more accurate.

## Ways to help

- **Suggest a correction.** Open a place on the map and choose **Suggest an edit**. It opens a GitHub issue that already names the place, the edition and the view. Say what is wrong or missing and, if you can, which source shows it.
- **Add a source.** A dated plan, view, photograph, survey or written record that the atlas does not use yet is the most valuable contribution. Give the title, date, holding institution, a link or reference, and its rights.
- **Change the data or the code.** Fork the repository, make the change on a branch and open a pull request. The sections below explain how.

## How sure the atlas is

Each modelled attribute (position, footprint, height, roof, appearance and date) carries an evidence grade, shown under **Inspect the reconstruction**:

| Grade | Meaning |
| --- | --- |
| A · Measured | A measurement for the edition, or for its nearest dates before and after |
| B · Depicted | Visible in a dated plan, view or photograph |
| C · Inferred | Reasoned from later or comparable evidence, with the reasoning written down |
| D · Placeholder | A stand-in value where no evidence fixes the attribute yet. In a detailed site, only the height and roof of a feature dated before 900 may be graded D. |

A change that raises a grade needs the source that justifies it. [Evidence and audit](research/notes/city/city-evidence.md) and [Historical sources](research/notes/city/city-sources.md) describe the rules, and [Rights](docs/rights.md) lists the terms of every source the build ships.

## Working on the code

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Run the four checks before you open a pull request. GitHub Actions runs them again on every pull request, and its `ci-ok` check must pass before the pull request can merge:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

For changes to the viewer, also run the browser tests that cover it (`npm run test:e2e`, after `npx playwright install chromium`), which CI does not run, and quote their results in the pull request. Do not commit build output, logs or screenshots.

## Review

An independent reviewer, someone who did not make the change, checks every pull request against its sources before it merges. Corrections are credited in the pull request and its history.
