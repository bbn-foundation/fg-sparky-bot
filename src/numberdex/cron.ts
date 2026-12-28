import type { NumberhumanStore } from "#stores-types";
import { Logger } from "#utils/logger.ts";
import { Baker, FilePersistenceProvider } from "cronbake";
import type { Client } from "discord.js";
import { setupCallback } from "./handler.ts";

export const NumberdexBaker: Baker = Baker.create({
  logger: Logger,
  persistence: {
    enabled: true,
    strategy: "file",
    provider: new FilePersistenceProvider("./numbers/numberdex-cron-jobs.json"),
    autoRestore: true,
  },
});

export async function setupCronJobs(
  client: Client,
  store: NumberhumanStore,
  baker: Baker,
): Promise<void> {
  await baker.ready();
  const jobs = baker.getAllJobs();
  Logger.info(`re-adding callbacks to cron jobs...`);
  jobs.forEach(async (job, name) => {
    if (/numberdex-channel-[0-9]+/v.test(name)) {
      try {
        const channel = await client.channels.fetch(name.slice(name.lastIndexOf("-") + 1));
        if (channel && channel.isSendable() && !channel.isDMBased() && !channel.isThread()) {
          return setupCallback(store, job, channel);
        }

        Logger.error(`invalid numberdex channel for job ${name}, removing`);
        job.destroy();
      } catch {
        Logger.error(`failed to setup cron job: %s, removing job`, name);
        job.destroy();
      }
    }

    return job;
  });
}
