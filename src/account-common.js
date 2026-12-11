// The VeniceXplorer account, shared with venicexplorer.com: its Cognito user pool and the checks that need no AWS code,
// safe for the startup bundle. Both IDs are public, since every page that signs people in ships them.
export const userPoolId = 'us-east-1_TlYZ7FJiz'
export const userPoolClientId = '6qob4ahh6aes2u67g1tkgp98if'

/** True when this browser holds a signed-in account, so the page loads the account chunk at start to show the name.
 * @param {(key: string) => string | null} read */
export function hasStoredSession(read = key => localStorage.getItem(key)) {
  try {
    return Boolean(read('CognitoIdentityServiceProvider.' + userPoolClientId + '.LastAuthUser'))
  } catch {
    // Storage that the browser blocks holds no session.
    return false
  }
}

/** The password rules of venicexplorer.com's sign-up form. */
export function validPassword(password) {
  return password.length >= 8 && password.length <= 100 && /[a-z]/.test(password) && /[A-Z]/.test(password) &&
    /\d/.test(password) && /[!@#$%^&*(),.?":{}|<>]/.test(password)
}

const errorKeys = {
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
}

/** The key in `copy[locale].account.errors` for an error that Cognito or Amplify throws, by its name. */
export function errorKey(error) {
  const name = error?.name
  return typeof name === 'string' && Object.hasOwn(errorKeys, name) ? errorKeys[name] : 'failed'
}
