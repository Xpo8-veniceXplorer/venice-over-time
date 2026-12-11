// The accuracy standard: "Every dated change rests on one primary record or on two independent sources that do not derive
// from each other" (docs/citywide-3d-delivery-plan.md#accuracy-standard). An event that meets neither says what is
// missing in `corroborationPending`, keeps date grade C, and is counted in the research directory's open question.
// Independence follows research/notes/city/event-sources-audit.md#method.
import assert from 'node:assert/strict'
import test from 'node:test'
import eventList from '../research/data/period-city/events.json' with { type: 'json' }
import gaps from '../research/directory/gaps/dated-changes.json' with { type: 'json' }

const { events } = eventList
const independent = event => event.secondarySources.filter(source => source.independent === true).length

test('every dated change has a primary record, two independent sources or a recorded open question', () => {
  for (const event of events) {
    for (const source of event.secondarySources) assert.ok(source.independent === undefined || source.independent === true, `${event.id}: independent flag`)
    if (event.primaryRecord !== null) {
      assert.equal(event.corroborationPending, undefined, `${event.id}: a primary record settles the rule`)
    } else if (event.corroborationPending !== undefined) {
      assert.ok(event.corroborationPending.trim().length > 20, `${event.id}: say what is missing`)
      assert.equal(event.dateGrade, 'C', `${event.id}: an uncorroborated date stays C`)
    } else {
      assert.ok(independent(event) >= 2, `${event.id}: two independent sources`)
    }
  }
})

test('a date graded A or B without a primary record rests on two independent sources', () => {
  for (const event of events.filter(({ primaryRecord, dateGrade }) => primaryRecord === null && dateGrade !== 'C')) {
    assert.equal(event.dateGrade, 'B', `${event.id}: grade A needs a primary record`)
    assert.equal(event.corroborationPending, undefined, event.id)
    assert.ok(independent(event) >= 2, event.id)
  }
})

test('the research directory counts the dated changes still waiting for corroboration', () => {
  const pending = events.filter(event => event.corroborationPending !== undefined).length
  const gap = gaps.find(({ id }) => id === 'dated-changes-corroboration')
  assert.ok(gap, 'open question entry')
  assert.match(gap.text.en, new RegExp(`\\b${pending} of the ${events.length} dated changes\\b`))
})
