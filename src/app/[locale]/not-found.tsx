import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";

export default function NotFound() {
  const { common } = getDictionary("ru");
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-6xl font-semibold text-brand">404</p>
      <h1 className="mt-4 text-xl font-semibold">{common.notFound}</h1>
      <Link href="/" className="btn-primary mt-8">{common.toHome}</Link>
    </div>
  );
}
