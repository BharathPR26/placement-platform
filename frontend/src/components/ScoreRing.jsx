export default function ScoreRing({score,label}){
  return <div className="score-ring" style={{'--score': (score ?? 0)+'%'}} aria-label={label}>
    <strong>{score == null ? '—' : score+'%'}</strong>
  </div>;
}
