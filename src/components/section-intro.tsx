type SectionIntroProps = {
  eyebrow: string;
  title: string;
  body: string;
  align?: "left" | "split";
  headingLevel?: 1 | 2;
};

export function SectionIntro({
  eyebrow,
  title,
  body,
  align = "split",
  headingLevel = 1,
}: SectionIntroProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <div
      className={`mb-10 grid gap-6 ${
        align === "split" ? "lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" : ""
      }`}
    >
      <div>
        <p className="eyebrow mb-4">{eyebrow}</p>
        <Heading className="section-title max-w-2xl text-white">{title}</Heading>
      </div>
      <p className="body-md max-w-2xl">{body}</p>
    </div>
  );
}
