/*
 * youtube.js - the only code that loads the YouTube IFrame Player API (INTEROPERABILITY).
 * Docs: https://developers.google.com/youtube/iframe_api_reference (no API key needed).
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
const SCRIPT_URL = 'https://www.youtube.com/iframe_api';
const LOAD_TIMEOUT_MS = 10000;

let loading = null;

/** Loads YouTube's script once and resolves with the global YT object. */
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loading = null; // so the next attempt starts fresh
      reject(new Error('Could not reach YouTube. Check your internet connection.'));
    };
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT);
    };
    script.src = SCRIPT_URL;
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

const ID_PATTERN = /^[\w-]{11}$/;

/** Returns the 11-character video id from a YouTube link (or a bare id), or null if there is none. */
export function parseVideoId(text) {
  const input = text.trim();
  if (ID_PATTERN.test(input)) return input;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, pathId] = url.pathname.split('/');
    id = ['embed', 'shorts', 'live'].includes(kind) ? pathId : url.searchParams.get('v');
  }
  return ID_PATTERN.test(id ?? '') ? id : null;
}

/** Explains YouTube's error codes in plain words. */
export function describeError(code) {
  if (code === 2) return 'That video link is not valid.';
  if (code === 100) return 'That video was removed or is private.';
  if (code === 101 || code === 150) return 'The owner does not allow this video on other sites. Try another one.';
  return 'YouTube could not play that video. Try another one.';
}
