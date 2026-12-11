// Sign-in and sign-up with the VeniceXplorer account, the Cognito user pool that venicexplorer.com uses.
// Loaded on first use, or at start when this browser holds a session (account-common.js).
import { Amplify } from 'aws-amplify'
import { confirmSignUp, fetchAuthSession, resendSignUpCode, signIn, signOut, signUp } from 'aws-amplify/auth'
import { errorKey, userPoolClientId, userPoolId, validPassword } from './account-common.js'
import { copy } from './copy.js'
import { escape as h } from './markup.js'

Amplify.configure({ Auth: { Cognito: { userPoolId, userPoolClientId } } })

/** The signed-in person from the ID token, which Amplify refreshes once it expires, or null when signed out. */
export async function currentUser() {
  const payload = (await fetchAuthSession()).tokens?.idToken?.payload
  if (!payload) return null
  const email = String(payload.email ?? '')
  const firstName = String(payload.given_name ?? '')
  return { firstName: firstName || email, name: [firstName, payload.family_name].filter(Boolean).join(' '), email }
}

/**
 * Shows the account in the dialog: the person's name and Sign out when signed in, otherwise the sign-in form.
 * @param {HTMLDialogElement} dialog
 * @param {HTMLElement} host the dialog's content
 * @param {string} locale
 * @param {(user: Awaited<ReturnType<typeof currentUser>>, notice: string) => void} changed called once the person signs in or out
 */
export async function openAccount(dialog, host, locale, changed) {
  const a = copy[locale].account
  // The account emails' language (the pool's custom email sender reads it on sign-up and resend).
  const clientMetadata = { locale }
  // The email and password of an account that waits for its emailed code.
  let pending
  // The account view in the dialog. Once other content replaces it, answers that arrive late leave the dialog alone.
  let shown
  const active = () => shown.isConnected
  // While Cognito answers, every button of the view is disabled, even in a view shown meanwhile, so the person
  // can neither switch views nor send a request twice.
  let busy = false
  const hold = on => {
    busy = on
    for (const button of shown.querySelectorAll('button')) button.disabled = on
  }
  const field = (name, label, type, extra = '') =>
    `<label>${h(label)}<input name="${name}" type="${type}" ${extra} required></label>`
  const message = '<p class="account-message" role="alert"></p>'
  const views = {
    signIn: email => `<h2>${h(a.signIn)}</h2><p>${h(a.signInNote)}</p>
      <form>${field('email', a.email, 'email', `autocomplete="email" value="${h(email ?? '')}"`)}${field('password', a.password, 'password', 'autocomplete="current-password"')}
      ${message}<button class="account-submit">${h(a.signIn)}</button></form>
      <p class="account-links"><a href="${h(a.forgotURL)}" target="_blank" rel="noopener">${h(a.forgot)}</a>
      <button type="button" data-account-view="signUp">${h(a.create)}</button></p>`,
    signUp: () => `<h2>${h(a.create)}</h2><p>${h(a.createNote)}</p>
      <form>${field('firstName', a.firstName, 'text', 'autocomplete="given-name" minlength="2" maxlength="50"')}${field('lastName', a.lastName, 'text', 'autocomplete="family-name" minlength="2" maxlength="50"')}
      ${field('email', a.email, 'email', 'autocomplete="email"')}${field('password', a.password, 'password', 'autocomplete="new-password" maxlength="100"')}
      <small>${h(a.errors.password)}</small>${field('repeat', a.repeatPassword, 'password', 'autocomplete="new-password"')}
      ${message}<button class="account-submit">${h(a.createSubmit)}</button></form>
      <p class="account-links"><button type="button" data-account-view="signIn">${h(a.haveAccount)}</button></p>`,
    confirm: () => `<h2>${h(a.checkEmail)}</h2><p>${h(a.codeSent)} <b>${h(pending.email)}</b>.</p>
      <form>${field('code', a.code, 'text', 'inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"')}
      ${message}<button class="account-submit">${h(a.confirm)}</button></form>
      <p class="account-links"><button type="button" data-account-resend>${h(a.resend)}</button></p>`,
    account: user => `<h2>${h(a.yours)}</h2><p><b>${h(user.name)}</b><br>${h(user.email)}</p>
      <button type="button" class="account-submit" data-account-sign-out>${h(a.signOut)}</button>`,
  }
  const focusFirst = () => /** @type {HTMLElement | null} */ (host.querySelector('input, .account-submit'))?.focus()
  const say = (text, ok = false) => {
    const line = shown.querySelector('.account-message')
    line.textContent = text
    line.classList.toggle('ok', ok)
  }
  // Runs a step while the view's buttons are disabled. A step returns an error key for input it refuses before
  // calling Cognito.
  async function run(step) {
    say('')
    hold(true)
    try {
      const problem = await step()
      if (problem) say(a.errors[problem])
    } catch (error) {
      say(a.errors[errorKey(error)])
    } finally {
      hold(false)
    }
  }
  async function enter(email, password) {
    const { nextStep } = await signIn({ username: email, password })
    if (nextStep.signInStep === 'CONFIRM_SIGN_UP') {
      // An account that never entered its code gets a fresh one, as on venicexplorer.com. The code form opens
      // first, so a code that arrived earlier still works when Cognito refuses to send another.
      pending = { email, password }
      if (active()) show('confirm')
      await resendSignUpCode({ username: email, options: { clientMetadata } })
      return
    }
    if (nextStep.signInStep !== 'DONE') return nextStep.signInStep === 'RESET_PASSWORD' ? 'reset' : 'failed'
    if (active()) dialog.close()
    changed(await currentUser(), a.signedIn)
  }
  const steps = {
    signIn: ({ email, password }) => enter(email, password),
    async signUp({ firstName, lastName, email, password, repeat }) {
      if (!validPassword(password)) return 'password'
      if (password !== repeat) return 'mismatch'
      await signUp({
        username: email,
        password,
        // custom:role 0 is a visitor's account on venicexplorer.com.
        options: { userAttributes: { email, given_name: firstName, family_name: lastName, 'custom:role': '0' }, clientMetadata },
      })
      pending = { email, password }
      if (active()) show('confirm')
    },
    async confirm({ code }) {
      await confirmSignUp({ username: pending.email, confirmationCode: code })
      // Cognito has taken the code, so the sign-in runs from the sign-in form: if it fails, the person signs in there.
      if (active()) show('signIn', pending.email)
      return enter(pending.email, pending.password)
    },
  }
  function show(view, user) {
    host.innerHTML = `<div class="account">${views[view](user)}</div>`
    shown = host.firstElementChild
    const form = host.querySelector('form')
    if (form) form.onsubmit = event => {
      event.preventDefault()
      run(() => steps[view](Object.fromEntries(new FormData(form))))
    }
    for (const button of /** @type {NodeListOf<HTMLElement>} */ (host.querySelectorAll('[data-account-view]')))
      button.onclick = () => show(button.dataset.accountView)
    const resend = /** @type {HTMLButtonElement | null} */ (host.querySelector('[data-account-resend]'))
    if (resend) resend.onclick = () => run(async () => {
      await resendSignUpCode({ username: pending.email, options: { clientMetadata } })
      say(a.resent, true)
    })
    const leave = /** @type {HTMLButtonElement | null} */ (host.querySelector('[data-account-sign-out]'))
    if (leave) leave.onclick = async () => {
      leave.disabled = true
      // Amplify removes this browser's tokens even when it cannot reach Cognito to revoke them.
      await signOut()
      if (active()) dialog.close()
      changed(null, a.signedOut)
    }
    if (busy) hold(true)
    if (dialog.open) focusFirst()
  }
  const user = await currentUser().catch(() => null)
  show(user ? 'account' : 'signIn', user)
  if (!dialog.open) dialog.showModal()
  focusFirst()
}
