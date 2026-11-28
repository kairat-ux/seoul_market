import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Tariffs } from "./pricing";
import { getTariffs } from "./settings-repo";

export const TARIFFS_TAG = "tariffs";

/** Tariffs rarely change; cache them and refresh via updateTag(TARIFFS_TAG) when an admin saves. */
export async function getCachedTariffs(): Promise<Tariffs> {
  "use cache";
  cacheLife("hours");
  cacheTag(TARIFFS_TAG);
  return getTariffs();
}
