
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
