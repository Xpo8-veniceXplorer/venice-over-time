import { expect, test } from '@playwright/test'

const chunk = /\/assets\/account-[\w-]+\.js$/
const jwt = payload => ['{"alg":"none"}', JSON.stringify(payload), 'signature'].map(part => Buffer.from(part).toString('base64url')).join('.')

/**
 * Stands in for the Cognito user pool's API, so Amplify runs its real sign-up, SRP sign-in and sign-out in the
 * browser. It holds one account, Jane Doe's, accepts the code 123456, and records the calls the page makes.
 * `resendRefused` refuses new codes, `signInFailures` refuses that many sign-ins and `held` delays the answers to
 * sign-ins and new codes until it resolves.
 */
async function stubCognito(page, { confirmed = false, wrongPassword = false, resendRefused = false, signInFailures = 0, held = undefined } = {}) {
  const calls = []
  await page.route(/^https:\/\/cognito-idp\.us-east-1\.amazonaws\.com\//, async route => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 200, headers: cors })
    const action = route.request().headers()['x-amz-target'].split('.').pop()
    const body = route.request().postDataJSON()
    calls.push({ action, body })
    const reply = (status, json) => route.fulfill({ status, headers: cors, contentType: 'application/x-amz-json-1.1', body: JSON.stringify(json) })
    const refuse = type => reply(400, { __type: type, message: type })
    const delivery = { CodeDeliveryDetails: { DeliveryMedium: 'EMAIL', AttributeName: 'email', Destination: 'j***@e***' } }
    const now = Math.floor(Date.now() / 1000)
    if (action === 'SignUp') return reply(200, { UserConfirmed: false, UserSub: 'jane', ...delivery })
    if (action === 'ResendConfirmationCode') {
      await held
      return resendRefused ? refuse('LimitExceededException') : reply(200, delivery)
    }
    if (action === 'ConfirmSignUp') {
      if (confirmed) return refuse('NotAuthorizedException')
      if (body.ConfirmationCode !== '123456') return refuse('CodeMismatchException')
      confirmed = true
      return reply(200, {})
    }
    if (action === 'InitiateAuth') {
      if (!confirmed) return refuse('UserNotConfirmedException')
      return reply(200, {
        ChallengeName: 'PASSWORD_VERIFIER',
        ChallengeParameters: { SALT: 'abcdef', SRP_B: 'f'.repeat(512), SECRET_BLOCK: 'c2VjcmV0', USER_ID_FOR_SRP: 'jane', USERNAME: 'jane' },
      })
    }
    if (action === 'RespondToAuthChallenge') {
      await held
      if (wrongPassword) return refuse('NotAuthorizedException')
      if (signInFailures-- > 0) return refuse('TooManyRequestsException')
      return reply(200, {
        ChallengeParameters: {},
        AuthenticationResult: {
          AccessToken: jwt({ sub: 'jane', username: 'jane', token_use: 'access', origin_jti: 'session', iat: now, exp: now + 3600 }),
          IdToken: jwt({ sub: 'jane', 'cognito:username': 'jane', email: 'jane@example.org', given_name: 'Jane', family_name: 'Doe', token_use: 'id', iat: now, exp: now + 3600 }),
          RefreshToken: 'refresh-token',
          ExpiresIn: 3600,
          TokenType: 'Bearer',
        },
      })
    }
    if (action === 'RevokeToken') return reply(200, {})
    return refuse('InvalidParameterException')
  })
  return calls
}

// The tests open the 2D comparison view. While software WebGL builds the 3D scene, the page answers clicks
// seconds late, and the account works the same in every view.
async function visit(page, path) {
  if (path) await page.goto(path + '?view=split')
  else await page.reload()
  await page.waitForSelector('html.ready')
}

// The account code runs after the click handler returns, so an exception there reaches only the page.
let pageErrors
test.beforeEach(({ page }) => {
  pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
})
test.afterEach(() => expect(pageErrors).toEqual([]))

test('a signed-out visitor loads no account code until opening the account', async ({ page }) => {
  const loaded = []
  page.on('request', request => chunk.test(request.url()) && loaded.push(request.url()))
  await visit(page, '/')
  expect(loaded).toEqual([])
  await page.locator('#account').click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page.getByRole('dialog').getByLabel('Email')).toBeFocused()
  expect(loaded).toHaveLength(1)
})

test('a new account confirms its emailed code, signs in, stays signed in after a reload and signs out', async ({ page }) => {
  const calls = await stubCognito(page)
  await visit(page, '/')
  const account = page.locator('#account')
  await expect(account).toHaveText('Sign in')
  await account.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Create an account' }).click()
  await expect(dialog.getByRole('heading', { name: 'Create an account' })).toBeVisible()
  await dialog.getByLabel('First name').fill('Jane')
  await dialog.getByLabel('Last name').fill('Doe')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password', { exact: true }).fill('gondola1!')
  await dialog.getByLabel('Repeat password').fill('gondola1!')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(dialog.getByRole('alert')).toHaveText(/^At least 8 characters, with capital and small letters/)
  await dialog.getByLabel('Password', { exact: true }).fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('The passwords do not match.')
  expect(calls).toEqual([])

  await dialog.getByLabel('Repeat password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(dialog.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await expect(dialog).toContainText('Enter the 6-digit code we sent to jane@example.org.')
  const signUp = calls.find(({ action }) => action === 'SignUp').body
  expect(signUp.Username).toBe('jane@example.org')
  expect(signUp.ClientMetadata).toEqual({ locale: 'en' })
  expect(Object.fromEntries(signUp.UserAttributes.map(({ Name, Value }) => [Name, Value])))
    .toEqual({ email: 'jane@example.org', given_name: 'Jane', family_name: 'Doe', 'custom:role': '0' })

  await dialog.getByLabel('Code').fill('000000')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('That code is not right. Check the email and try again.')
  await dialog.getByLabel('Code').fill('123456')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog).toBeHidden()
  await expect(account).toHaveText('Jane')
  await expect(page.locator('#notice')).toHaveText('Signed in')

  await visit(page)
  await expect(account).toHaveText('Jane')
  await account.click()
  await expect(dialog.getByRole('heading', { name: 'Your account' })).toBeVisible()
  await expect(dialog).toContainText('Jane Doe')
  await expect(dialog).toContainText('jane@example.org')
  await dialog.getByRole('button', { name: 'Sign out' }).click()
  await expect(dialog).toBeHidden()
  await expect(account).toHaveText('Sign in')
  await expect(page.locator('#notice')).toHaveText('Signed out')
  expect(calls.find(({ action }) => action === 'RevokeToken').body.Token).toBe('refresh-token')
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('CognitoIdentityServiceProvider.')))).toEqual([])
})

test('an Italian account that never entered its code gets a new one in Italian on sign-in', async ({ page }) => {
  const calls = await stubCognito(page)
  await visit(page, '/it/')
  await page.locator('#account').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Accedi' }).click()
  await expect(dialog.getByRole('heading', { name: 'Controlla la tua email' })).toBeVisible()
  // The code form opens before the automatic request for a new code, whose answer enables its resend button.
  await expect(dialog.getByRole('button', { name: 'Invia un nuovo codice' })).toBeEnabled()
  expect(calls.filter(({ action }) => action === 'ResendConfirmationCode').map(({ body }) => body.ClientMetadata)).toEqual([{ locale: 'it' }])

  await dialog.getByRole('button', { name: 'Invia un nuovo codice' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Abbiamo inviato un nuovo codice.')
  await dialog.getByLabel('Codice').fill('123456')
  await dialog.getByRole('button', { name: 'Conferma' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('#account')).toHaveText('Jane')
  await expect(page.locator('#notice')).toHaveText('Accesso effettuato')
})

test('a wrong password keeps the form open with Cognito’s refusal', async ({ page }) => {
  await stubCognito(page, { confirmed: true, wrongPassword: true })
  await visit(page, '/')
  await page.locator('#account').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password').fill('Wrong1!pass')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Incorrect email or password.')
  await expect(dialog.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  await expect(page.locator('#account')).toHaveText('Sign in')
})

test('an account that Cognito sends no new code can still enter the code it already has', async ({ page }) => {
  let answer
  await stubCognito(page, { resendRefused: true, held: new Promise(resolve => { answer = resolve }) })
  await visit(page, '/')
  await page.locator('#account').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await expect(dialog.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  // The code form opens while the automatic request for a new code is out, and cannot send a second one.
  await expect(dialog.getByRole('button', { name: 'Send a new code' })).toBeDisabled()
  answer()
  await expect(dialog.getByRole('alert')).toHaveText('Too many attempts. Try again later.')
  await expect(dialog.getByRole('button', { name: 'Send a new code' })).toBeEnabled()
  await dialog.getByLabel('Code').fill('123456')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('#account')).toHaveText('Jane')
})

test('after Cognito takes the code, a failed sign-in leaves the sign-in form with the email filled in', async ({ page }) => {
  // Amplify retries a throttled request twice, so three refusals reach the page.
  const calls = await stubCognito(page, { signInFailures: 3 })
  await visit(page, '/')
  await page.locator('#account').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await dialog.getByLabel('Code').fill('123456')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(dialog.getByRole('alert')).toHaveText('Too many attempts. Try again later.')
  await expect(dialog.getByLabel('Email')).toHaveValue('jane@example.org')
  await dialog.getByLabel('Password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('#account')).toHaveText('Jane')
  expect(calls.filter(({ action }) => action === 'ConfirmSignUp')).toHaveLength(1)
})

test('a sign-in that answers after the dialog shows other notes leaves them open and still shows the name', async ({ page }) => {
  let answer
  await stubCognito(page, { confirmed: true, held: new Promise(resolve => { answer = resolve }) })
  await visit(page, '/')
  await page.locator('#account').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Email').fill('jane@example.org')
  await dialog.getByLabel('Password').fill('Gondola1!')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await expect(dialog.getByRole('button', { name: 'Create an account' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.locator('#survey-credit').click()
  await expect(dialog).toBeVisible()
  const notes = await page.locator('#dialog-content').innerHTML()
  answer()
  await expect(page.locator('#account')).toHaveText('Jane')
  await expect(dialog).toBeVisible()
  expect(await page.locator('#dialog-content').innerHTML()).toBe(notes)
})
