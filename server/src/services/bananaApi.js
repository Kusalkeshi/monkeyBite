/*
 * bananaApi.js - client for the third-party Banana API (INTEROPERABILITY).
 *
 * The Banana API is a web service written in PHP by Marc Conrad and runs on a
 * different server. Our Node.js code talks to it over HTTPS using a REST-style GET
 * request and receives JSON, so the two systems interoperate without sharing a
 * language or platform - only the protocol (HTTP) and data format (JSON).
 *
 *   Request : GET https://marcconrad.com/uob/banana/api.php?out=json
 *   Response: { "question": "<url of a PNG puzzle image>", "solution": 7 }
 *
 * Source / documentation: https://marcconrad.com/uob/banana/doc.php
 * AI-assisted: initial version generated with Claude (Anthropic), reviewed and adapted by the student.
 */
import { config } from '../config.js';

export class BananaApiError extends Error {}

export async function fetchPuzzle() {
  let response;
  try {
    // Never wait forever on someone else's server.
    response = await fetch(config.bananaApiUrl, { signal: AbortSignal.timeout(8000) });
  } catch (err) {
    throw new BananaApiError(`Banana API unreachable: ${err.message}`);
  }
  if (!response.ok) {
    throw new BananaApiError(`Banana API responded with HTTP ${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new BananaApiError('Banana API returned invalid JSON');
  }

  // Validate external data before trusting it.
  const solution = Number(data?.solution);
  if (typeof data?.question !== 'string' || !/^https?:\/\//.test(data.question) ||
      !Number.isInteger(solution)) {
    throw new BananaApiError('Banana API returned an unexpected format');
  }
  return { image: data.question, solution };
}
