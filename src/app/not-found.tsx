import ErrorScreen from "@/components/ErrorScreen";
import { getDict } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getDict();
  return <ErrorScreen title={t.errors.notFoundTitle} body={t.errors.notFoundBody} retryHref="/card/new" retryLabel={t.landing.makeCard} />;
}
