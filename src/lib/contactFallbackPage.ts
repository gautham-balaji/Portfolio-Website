/**
 * What POST /api/contact answers when a browser without JavaScript submits the
 * form: a small page of its own instead of raw JSON.
 *
 * A caught bot gets the same success page and status as a person, so the page
 * never reveals which check caught it. The colours are copied from
 * src/styles/global.css because this route has no access to the stylesheet.
 */

const DEEP = '#10247d';
const SOFT = '#d3ddfb';
const LINE = '#7f97ea';

export interface ContactFallbackPageOptions {
  title: string;
  heading: string;
  message: string;
  /** Surface the direct email address as an actionable alternative. */
  showMailto?: boolean;
  /** Per-field validation problems, shown as a plain list when present. */
  fieldErrors?: Record<string, string>;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CONTACT_EMAIL = 'gautham.balajis@gmail.com';

export function renderContactFallbackPage(options: ContactFallbackPageOptions): string {
  const { title, heading, message, showMailto = false, fieldErrors } = options;

  const fieldMessages = fieldErrors ? Object.values(fieldErrors) : [];
  const fieldList =
    fieldMessages.length > 0
      ? `<ul>${fieldMessages.map((msg) => `<li>${escapeHtml(msg)}</li>`).join('')}</ul>`
      : '';

  const mailtoLine = showMailto
    ? `<p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: dark; }
  body {
    background: ${DEEP};
    color: ${SOFT};
    font: 400 18px/1.55 Verdana, system-ui, sans-serif;
    margin: 0;
    padding: clamp(3rem, 12vw, 8rem) 1.25rem;
  }
  .wrap { max-width: 36rem; margin: 0 auto; }
  h1 { font-size: clamp(2rem, 6vw, 3rem); line-height: 1.05; letter-spacing: -0.03em; color: #fff; margin: 0 0 1rem; }
  p { margin: 0 0 1rem; }
  ul { margin: 0 0 1.5rem; padding-left: 1.25rem; }
  a { color: #fff; text-underline-offset: 0.2em; }
  .back {
    display: inline-block;
    margin-top: 1rem;
    padding: 14px 24px;
    border-radius: 6px;
    box-shadow: inset 0 0 0 2px ${LINE};
    font-weight: 700;
    text-decoration: none;
  }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(message)}</p>
    ${fieldList}
    ${mailtoLine}
    <a class="back" href="/#contact">Back to the form</a>
  </div>
</body>
</html>
`;
}
