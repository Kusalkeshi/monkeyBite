/*
 * VideoPanel.jsx - a small YouTube player that stays on screen while you play.
 * Nothing is loaded from YouTube until the player opens this panel.
 *
 * Events handled here: form submit (new link) and the YouTube player's own
 * onReady / onStateChange / onError events.
 *
 * AI-assisted: generated with Claude (Anthropic), reviewed by the student.
 */
import { useEffect, useRef, useState } from 'react';
import { describeError, loadYouTubeApi, parseVideoId } from '../services/youtube.js';

const VIDEO_KEY = 'bananaRush.videoId';
const DEFAULT_VIDEO = 'aqz-KE-bpKQ'; // "Big Buck Bunny" (c) Blender Foundation, CC BY 3.0
const VIDEO_VOLUME = 30; // out of 100, so the game sounds can still be heard

function savedVideo() {
  try {
    return parseVideoId(localStorage.getItem(VIDEO_KEY) ?? '') ?? DEFAULT_VIDEO;
  } catch {
    return DEFAULT_VIDEO;
  }
}

export default function VideoPanel({ onClose }) {
  const [videoId, setVideoId] = useState(savedVideo);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0); // goes up on every submit, so the same link can be retried
  const holderRef = useRef(null);

  // Build a player for the current video; remove it when the video changes or the panel closes.
  useEffect(() => {
    let player = null;
    let cancelled = false;
    const holder = holderRef.current;
    const target = document.createElement('div'); // YouTube swaps this element for its iframe
    holder.replaceChildren(target);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player = new YT.Player(target, {
          width: '100%',
          height: '100%',
          host: 'https://www.youtube-nocookie.com',
          videoId,
          playerVars: { autoplay: 1, rel: 0, playsinline: 1, origin: window.location.origin },
          events: {
            onReady: (event) => event.target.setVolume(VIDEO_VOLUME),
            onStateChange: (event) => {
              // Clicking the video moves the keyboard into it; give it back so the monkey can be steered.
              if (event.data === YT.PlayerState.PLAYING && holder.contains(document.activeElement)) {
                document.activeElement.blur();
              }
            },
            onError: (event) => setError(describeError(event.data)),
          },
        });
      })
      .catch((err) => !cancelled && setError(err.message));

    return () => {
      cancelled = true;
      player?.destroy?.();
      holder.replaceChildren();
    };
  }, [videoId, attempt]);

  function handleSubmit(event) {
    event.preventDefault();
    const id = parseVideoId(link);
    if (!id) {
      setError('Please paste a YouTube video link.');
      return;
    }
    try {
      localStorage.setItem(VIDEO_KEY, id);
    } catch {
      /* storage blocked: the choice lasts until the page is closed */
    }
    setError('');
    setLink('');
    setVideoId(id);
    setAttempt((n) => n + 1);
    document.activeElement?.blur(); // back to the game
  }

  return (
    // Keys typed in this panel must not steer the monkey or answer the puzzle.
    <aside className="video-panel" aria-label="YouTube video" onKeyDown={(e) => e.stopPropagation()}>
      <div className="video-head">
        <strong>🎬 Jungle TV</strong>
        <button className="icon-btn" onClick={onClose} title="Close video" aria-label="Close video">✕</button>
      </div>
      <div className="video-frame" ref={holderRef} />
      <form onSubmit={handleSubmit}>
        <input value={link} onChange={(e) => setLink(e.target.value)}
               placeholder="Paste a YouTube link" aria-label="YouTube link" />
        <button className="btn btn-small">Play</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </aside>
  );
}
