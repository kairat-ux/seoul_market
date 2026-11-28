interface SectionHeadingProps {
  title: string;
  text?: string;
  center?: boolean;
}

export function SectionHeading({ title, text, center = false }: SectionHeadingProps) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <h2 className="section-title">{title}</h2>
      {text && <p className="mt-3 text-muted">{text}</p>}
    </div>
  );
}
