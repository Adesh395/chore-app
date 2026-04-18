// Admin / sender email — all notifications come from this address
export const ADMIN_EMAIL = 'adeshnayak28@gmail.com';

// ─── Google OAuth2 Client IDs ────────────────────────────────────────────────
// Replace these placeholders after completing the Google Cloud setup steps
// in SETUP.txt (located at the project root).
export const GOOGLE_WEB_CLIENT_ID     = '722653208680-35hohirbip28i810l48f83pgius53t17.apps.googleusercontent.com';
export const GOOGLE_ANDROID_CLIENT_ID = '722653208680-gjtkjef2ajt0ql2ot3remupttg8mfnr7.apps.googleusercontent.com';
// ─────────────────────────────────────────────────────────────────────────────

const GMAIL_SEND = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

/**
 * Encode a plain-text email as a base64url RFC 2822 message.
 */
function buildRaw(to, subject, bodyText) {
  const msg = [
    `From: Office Chore Manager <${ADMIN_EMAIL}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    bodyText,
  ].join('\r\n');

  // btoa on React Native handles ASCII; encodeURIComponent + unescape handles UTF-8
  return btoa(unescape(encodeURIComponent(msg)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Send a single email via the Gmail API using an access token.
 * Throws on failure.
 */
export async function sendEmail(accessToken, { to, subject, body }) {
  const res = await fetch(GMAIL_SEND, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: buildRaw(to, subject, body) }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }
}

/**
 * Convenience: send a chore reminder to one or more assignees.
 */
export async function sendChoreReminder(accessToken, { chore, assignees, dateStr }) {
  const withEmail = assignees.filter(m => m?.email);
  if (!withEmail.length) throw new Error('No email addresses found for assignees.');

  const to      = withEmail.map(m => m.email).join(', ');
  const names   = withEmail.map(m => m.name).join(', ');
  const subject = `Chore Reminder: ${chore.title}`;
  const body    = [
    `Hi ${names},`,
    '',
    `This is a reminder that the chore "${chore.title}" is scheduled for ${dateStr}.`,
    '',
    'Please mark it as complete in the Office Chore Manager app once done.',
    '',
    'Thanks,',
    'Office Chore Manager',
  ].join('\n');

  await sendEmail(accessToken, { to, subject, body });
}
