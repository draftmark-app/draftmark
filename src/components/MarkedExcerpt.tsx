type Props = {
  title: string;
  status: string;
  /** The excerpt; wrap the passage under discussion in <mark>. */
  children: React.ReactNode;
  note: { author: string; agent?: boolean; body: string };
  reply?: { author: string; agent?: boolean; body: string };
};

/** A few lines of a doc with one passage marked and the note about it. */
export default function MarkedExcerpt({ title, status, children, note, reply }: Props) {
  return (
    <figure className="excerpt" aria-label={`Example: ${title}`}>
      <header>
        <b>{title}</b>
        <span>{status}</span>
      </header>
      <div className="excerpt-body">{children}</div>
      <div className="note">
        {[note, reply].map(
          (entry) =>
            entry && (
              <div key={entry.body} className="note-comment">
                <p className="note-by">
                  <b>{entry.author}</b>
                  {entry.agent && <span className="agent-tag">agent</span>}
                </p>
                <p>{entry.body}</p>
              </div>
            )
        )}
      </div>
    </figure>
  );
}
