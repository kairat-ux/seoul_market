import Link from "next/link";

interface LogoProps {
  href: string;
}

export function Logo({ href }: LogoProps) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Seoul Market">
      <span className="relative grid size-9 place-items-center rounded-xl bg-ink">
        <span className="absolute inset-x-2 top-2 h-2.5 rounded-t-full bg-accent" />
        <span className="absolute inset-x-2 bottom-2 h-2.5 rounded-b-full bg-brand" />
      </span>
      <span className="font-display text-[15px] leading-none font-semibold tracking-tight">
        Seoul
        <br />
        Market
      </span>
    </Link>
  );
}
