// Looping demo: the start and finish photos fade into each other, like a short clip.
// Exercises with a single photo show that key position with a slow zoom instead.
import { useState } from 'react';

export default function ExerciseDemo({ exercise: x }) {
  const [paused, setPaused] = useState(false);

  if (!x.images?.length) {
    return (
      <a className="demo demo-none" href={x.videoUrl} target="_blank" rel="noopener noreferrer">
        <span>No photo demo for this one</span><strong>▶ Watch a video</strong>
      </a>
    );
  }
  const single = x.images.length === 1;
  return (
    <div className="demo-wrap">
      <button
        type="button"
        className={`demo${single ? ' demo-single' : ''}${paused ? ' paused' : ''}`}
        aria-label={`Demo of ${x.name}: ${single ? 'key position' : 'start and finish position'}. Click to ${paused ? 'play' : 'pause'}.`}
        onClick={() => setPaused((p) => !p)}
      >
        <img src={x.images[0]} alt="" loading="lazy" />
        {!single && <img src={x.images[1]} alt="" loading="lazy" className="demo-end" />}
        <span className="demo-label">
          {single ? <span>Key position</span> : <><span className="l-start">Start</span><span className="l-end">Finish</span></>}
        </span>
        <span className="demo-paused">Paused · click to play</span>
      </button>
      {x.credit && (
        <p className="photo-credit" title={`Photo: ${x.credit.by} · ${x.credit.license}`}>
          Photo: <a href={x.credit.url} target="_blank" rel="noopener noreferrer">{x.credit.by}</a> · {x.credit.license}
        </p>
      )}
    </div>
  );
}
