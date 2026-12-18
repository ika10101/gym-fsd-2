// Draws one of the canvas charts and redraws it when the window is resized.
import { useEffect, useRef } from 'react';
import { barChart, lineChart } from '../lib/chart.js';

export default function Chart({ type = 'line', points, label, ...options }) {
  const ref = useRef(null);
  const opts = JSON.stringify(options);

  useEffect(() => {
    const draw = () => ref.current && (type === 'bar' ? barChart : lineChart)(ref.current, points, JSON.parse(opts));
    const frame = requestAnimationFrame(draw);
    let t;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(draw, 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, [type, points, opts]);

  return <div className="chart-box"><canvas ref={ref} role="img" aria-label={label} /></div>;
}
