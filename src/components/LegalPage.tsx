interface LegalPageProps {
  title: string;
  draftNote: string;
  paragraphs: readonly string[];
}

export function LegalPage({ title, draftNote, paragraphs }: LegalPageProps) {
  return (
    <article className="container-page max-w-3xl py-12">
      <h1 className="page-title">{title}</h1>
      <p className="mt-6 rounded-2xl bg-warn-soft p-4 text-sm text-warn">{draftNote}</p>
      <div className="mt-8 space-y-4 text-muted">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
}
