# How to write a research directory entry

The research directory has one entry for every research note, data file, cited link and open question. `npm test` names each entry that is missing or wrong. If you add a source, copy an example below, change it and run:

```sh
node --test test/research-directory.test.js
```

Each folder holds JSON files, and each file is a list of entries. Add your entry to the end of a file on the same subject, or start a new file.

| You add | Folder |
| --- | --- |
| A link cited in `research/` or `src/` | `sources/` |
| A file in `research/notes/` | `notes/` |
| A file in `research/data/` | `datasets/` |
| A question the sources leave open | `gaps/` |

Text fields need English (`en`) and Italian (`it`). If you write only one language, leave the test failing and allow edits by maintainers: an agent adds the other language.

## A source

```json
{
  "url": "https://example.org/plan-of-venice",
  "title": "Plan of Venice",
  "creator": "Name of the maker",
  "date": "1729",
  "holder": "Institution that keeps it",
  "type": "map",
  "rights": "unverified",
  "note": {
    "en": "What it shows and what the atlas uses it for.",
    "it": "Che cosa mostra e per che cosa l’atlante lo usa."
  }
}
```

- `url` is exactly the link as the note or code cites it.
- `type` is `map`, `archive`, `book`, `article`, `view`, `photo`, `dataset`, `map-feature`, `image`, `encyclopedia` or `web`.
- `creator`, `date` and `reuse` are optional. `reuse` gives the holder's reuse terms, in both languages.
- `rights` is one of:

| `rights` | Meaning |
| --- | --- |
| `cleared` | A licence or the public domain allows reuse |
| `holder` | The holder says it knows of no restrictions |
| `own` | The project made it |
| `permission` | The holder lets the atlas publish it, and nobody else may reuse it |
| `unverified` | No terms are recorded. Use this when you are not sure |
| `restricted` | Its terms do not yet let the atlas publish what is read on it |

## A note or a data file

```json
{
  "path": "research/notes/city/my-note.md",
  "title": {
    "en": "What the note is about",
    "it": "Argomento della nota"
  },
  "summary": {
    "en": "What it finds, in one to three sentences.",
    "it": "Che cosa ne risulta, in una-tre frasi."
  },
  "editions": ["c1729"],
  "areas": ["san-polo"],
  "places": ["ponte-di-rialto"],
  "licence": "CC-BY-4.0"
}
```

- `editions`, `areas` and `places` are lists and may be empty. The test names any value it does not know.
- `licence` is `CC-BY-4.0` for your own research, or `ODbL-1.0` for data drawn from OpenStreetMap. [Licences](../../LICENSE-RESEARCH.md) explains the others.

## An open question

```json
{
  "id": "san-polo-house-date",
  "areaEditions": ["san-polo/c1729"],
  "status": "source",
  "text": {
    "en": "What is not known.",
    "it": "Che cosa non si sa."
  },
  "settle": {
    "en": "What would settle it.",
    "it": "Che cosa lo chiarirebbe."
  }
}
```

- `id` is new, in lower case, with hyphens.
- Name at least one area and date in `areaEditions`, or a place in `places`.
- `status` is `source` (needs a source), `archive` (needs an archive visit or reply), `rights` (waits for permission) or `contested` (sources disagree).
- Remove the entry when a change settles the question.
