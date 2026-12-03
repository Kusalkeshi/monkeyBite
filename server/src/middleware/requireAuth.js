/*
 * requireAuth.js - only lets a request through if the session belongs to a logged-in
 * user (VIRTUAL IDENTITY). The browser proves who it is with the session cookie;
 * the server looks the session up in MySQL and finds the userId stored at login.
 *
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
export function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'You must be logged in' });
  }
  next();
}
