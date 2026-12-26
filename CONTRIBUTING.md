# Contributing to Venice Over Time

[Leggi in italiano](CONTRIBUTING.it.md)

Venice Over Time is an open atlas of Venice from 421 to today. Every building, canal and landmark in it rests on dated sources, and anyone can help make it more accurate. Everyone who takes part follows the [code of conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Suggest a correction.** Open a place on the map and choose **Suggest an edit**. It opens the correction form with the place, the edition and the view already filled in. Say what is wrong or missing and, if you can, which source shows it. No GitHub account? The same card offers an email to [contact@venicexplorer.com](mailto:contact@venicexplorer.com) with the place, edition and view filled in, and a person files it as an issue for you.
- **Add a source.** A dated plan, view, photograph, survey or written record that the atlas does not use yet is the most valuable contribution. Open an issue with the **Add a source** form and give the title, date, holding institution, a link or reference, and its rights. You can attach photos or scans to the issue.
- **Report a bug.** If the viewer or the research pages misbehave, open an issue with the **Report a bug** form.
- **Change the data or the code.** Fork the repository, make the change on a branch and open a pull request. The sections below explain how. For a first change, pick a [starter issue](https://github.com/Xpo8-veniceXplorer/venice-over-time/labels/good%20first%20issue) and say in it that you are working on it.
- **Ask a question.** Use [Discussions](https://github.com/Xpo8-veniceXplorer/venice-over-time/discussions/categories/q-a).

You can write issues in English or Italian.

## What happens next

1. **An issue** gets labels for its area and date, and a reply in the thread. If no dated source supports it yet, it is labelled `needs source` and stays open for anyone to find one.
2. **A correction the evidence supports** becomes a pull request that links your issue and credits you.
3. **A pull request from you** waits for a maintainer to start its checks, because GitHub holds them for outside contributors. A reviewer then posts findings in the pull request, and a maintainer approves and merges it ([Review](#review)).
4. **After the merge** the change is published on the [live atlas](https://venicethroughtime.venicexplorer.com).

## How sure the atlas is

Each modelled attribute (position, footprint, height, roof, appearance and date) carries an evidence grade, shown under **Inspect the reconstruction**:

| Grade | Meaning |
| --- | --- |
| A · Measured | A measurement for the edition, or for its nearest dates before and after |
| B · Depicted | Visible in a dated plan, view or photograph |
| C · Inferred | Reasoned from later or comparable evidence, with the reasoning written down |
| D · Placeholder | A stand-in value where no evidence fixes the attribute yet. In a detailed site, only the height and roof of a feature dated before 900 may be graded D. |

A change that raises a grade needs the source that justifies it. [Evidence and audit](research/notes/city/city-evidence.md) and [Historical sources](research/notes/city/city-sources.md) describe the rules, and [Rights](docs/rights.md) lists the terms of every source the build ships.

## How the 3D model is built

Dated sources become data in `research/data/`: registered plans, traced outlines, dated events and evidence records. The city bake turns that data and the modern map into the walls, heights and roofs of each edition, in `public/city/tiles/` and `public/roofscape/`. The viewer in `src/` draws them. [Rebuilding the dated geography](research/notes/city/city-geography.md) gives the bake commands, which need [uv](https://docs.astral.sh/uv/) and Python 3.13.

You don't need to run the bake. If your pull request changes an input to it, then once it is approved an agent applies your data files to `main`, re-bakes them with `main`'s own scripts and opens a pull request with the new tiles and roofs that credits you. That pull request merges in place of yours.

## Working on the code

Use Node.js 22.12 or later. The history holds every re-baked tile, about 1 GiB, so a partial clone that downloads only the files you check out is quicker. Fork the repository on GitHub, then clone your fork, with your GitHub name in place of `YOUR-NAME`:

```sh
git clone --filter=blob:none https://github.com/YOUR-NAME/venice-over-time.git
cd venice-over-time
git switch -c my-change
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

Write in English or Italian. Each new research file or cited link needs an entry in the research directory with its text in both languages, and `npm test` names any that is missing. [How to write an entry](research/directory/README.md) gives an example of each kind to copy. If you write only one language, leave the test failing: an agent adds the other language to your pull request before it merges, so allow edits by maintainers when you open it.

For changes to the viewer, also run the browser tests that cover it (`npm run test:e2e`, after `npx playwright install chromium`), which CI does not run, and quote their results in the pull request. Do not commit build output, logs or screenshots.

## Review

An independent reviewer, someone who did not make the change, checks every pull request against its sources and posts what it finds in the pull request. A maintainer, [AuvreyDurelle](https://github.com/AuvreyDurelle) or [MustafaFahmy93](https://github.com/MustafaFahmy93), then approves and merges each pull request from an outside contributor. The `maintainer-approval` check holds it until then. Corrections are credited in the pull request and its history.

## Licence of contributions

You keep the copyright in your contribution and license it under the terms of the files it changes: the [MIT licence](LICENSE) for code, and CC BY 4.0 for research, reader text and data, or the other licence that [Licences for the research and data](LICENSE-RESEARCH.md) gives a file. Files marked `permission` hold readings that an archive lets only the atlas publish, so don't copy those readings into other work. Contribute only material you have the right to license that way.
