import test from 'node:test'
import assert from 'node:assert/strict'
import { errorKey, hasStoredSession, userPoolClientId, validPassword } from '../src/account-common.js'
import { copy } from '../src/copy.js'

test('a stored session is the signed-in user that Amplify records for this app client', () => {
  const stored = new Map([['CognitoIdentityServiceProvider.' + userPoolClientId + '.LastAuthUser', 'a1b2']])
  assert.equal(hasStoredSession(key => stored.get(key) ?? null), true)
  assert.equal(hasStoredSession(() => null), false)
  assert.equal(hasStoredSession(key => key === 'CognitoIdentityServiceProvider.another-client.LastAuthUser' ? 'a1b2' : null), false)
})

test('storage that the browser blocks counts as signed out', () => {
  assert.equal(hasStoredSession(() => { throw new DOMException('blocked', 'SecurityError') }), false)
})

test('a new password follows the venicexplorer.com sign-up rules', () => {
  assert.equal(validPassword('Gondola1!'), true)
  assert.equal(validPassword('Gond1!a'), false, 'fewer than 8 characters')
  assert.equal(validPassword('gondola1!'), false, 'no capital')
  assert.equal(validPassword('GONDOLA1!'), false, 'no small letter')
  assert.equal(validPassword('Gondola!!'), false, 'no number')
  assert.equal(validPassword('Gondola11'), false, 'no symbol from the list')
  assert.equal(validPassword('Gondola1_'), false, 'underscore is not in the list')
  assert.equal(validPassword('Aa1!' + 'x'.repeat(96)), true, '100 characters')
  assert.equal(validPassword('Aa1!' + 'x'.repeat(97)), false, '101 characters')
})

test('each Cognito error reads as its own message in both languages, and anything else as a general failure', () => {
  const cases = {
    NotAuthorizedException: 'wrongPassword',
    UserNotFoundException: 'noAccount',
    UsernameExistsException: 'exists',
    CodeMismatchException: 'wrongCode',
    ExpiredCodeException: 'expiredCode',
    LimitExceededException: 'tooMany',
    TooManyRequestsException: 'tooMany',
    TooManyFailedAttemptsException: 'tooMany',
    InvalidPasswordException: 'password',
    PasswordResetRequiredException: 'reset',
    NetworkError: 'offline',
    InternalErrorException: 'failed',
    toString: 'failed',
  }
  for (const [name, key] of Object.entries(cases)) {
    const error = Object.assign(new Error('from Cognito'), { name })
    assert.equal(errorKey(error), key, name)
    for (const locale of ['en', 'it']) assert.equal(typeof copy[locale].account.errors[key], 'string', locale + ' ' + key)
  }
  assert.equal(errorKey(undefined), 'failed')
  assert.equal(errorKey('NotAuthorizedException'), 'failed')
})
