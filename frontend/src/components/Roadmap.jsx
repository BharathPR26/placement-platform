export default function Roadmap({value}){
  if(!value) return null;
  return <section className="roadmap" id="learning-roadmap"><h2>Your four-week preparation roadmap</h2><p>{value.explanation}</p>
    <p>{value.source==='fallback'?'Generated from your recorded gaps':'Generated with Gemini'}</p>
    <div className="timeline">{value.roadmap.map(w=><section key={w.week}><h3>Week {w.week} · {w.focus}</h3>
      <ul>{[...w.actions,...w.practice].map((s,i)=><li key={i}>{s}</li>)}</ul><p>{w.milestone}</p></section>)}</div>
    <h3>Interview tips</h3><ul>{value.interview_tips.map(t=><li key={t}>{t}</li>)}</ul>
    <h3>Learning priorities</h3><ol>{value.learning_priorities.map(t=><li key={t}>{t}</li>)}</ol></section>;
}
