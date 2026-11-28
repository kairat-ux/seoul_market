import { permanentRedirect } from "next/navigation";
import { isLocale } from "@/i18n/config";

/** Registration happens automatically on first phone-code login. Old links land on /login. */
export default async function RegisterPage({ params }: PageProps<"/[locale]/register">) {
  const { locale } = await params;
  permanentRedirect(`/${isLocale(locale) ? locale : "ru"}/login`);
}
