import type { NumberhumanData} from "#db";
import { UserProfile } from "#db";
import { Numberhumans } from "#stores";
import type { ServerSlashCommandInteraction } from "#utils/types.ts";
import { italic, MessageFlags, type User } from "discord.js";
import { getNumberhumansBy } from "./numberhumans.ts";
import { NumberhumanSortingOrder } from "./sorting.ts";
import { PaginatedMessage } from "@sapphire/discord.js-utilities";

const duplicateCounts = new Map<string, number>();

function capitalize<T extends string>(val: T): Capitalize<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return `${val.charAt(0).toUpperCase()}${val.slice(1)}` as Capitalize<T>;
}

function createCollectionMessage(user: User, page: number, numberhumans: NumberhumanData[], chunk: number): string {
  const header = `# Numberhuman collection for ${user.displayName} (${user.username})`;

  const body = numberhumans.map(value => {
    const humanInStore = Numberhumans.get(value.id).expect("should not be undefined");
    const totalHP = value.totalHP(Numberhumans).toFixed(2);
    const totalAtk = value.totalAtk(Numberhumans).toFixed(2);
    const evolution = capitalize(value.evolution);
    return [
      `#${value.catchId}: Lv. ${value.level}, ${
      evolution === "None" ? "" : italic(`${evolution} `)
    }"${humanInStore.name}" (HP: ${totalHP}, ATK: ${totalAtk})`,
      duplicateCounts.has(humanInStore.name) ? `-# +${duplicateCounts.get(humanInStore.name)!} other duplicates numberhumans` : null
      ];
  });

  const bodyString = body.slice((page - 1) * chunk, page * chunk)
    .flat()
    .filter(value => value !== null)
    .join("\n");

  return `${header}\n\n${bodyString}`;
}

export default async function numberdexShowHumans(
  interaction: ServerSlashCommandInteraction,
  user: User,
  sortingOrder: NumberhumanSortingOrder,
  showDuplicates: boolean,
): Promise<void> {
  const dbUser = await UserProfile.findOne({
    where: {
      id: user.id,
      guildId: interaction.guildId,
    },
  });
  if (dbUser === null) return;
  const realNumbers = await getNumberhumansBy(
    sortingOrder,
    dbUser,
    Numberhumans,
  );
  if (realNumbers.length === 0) {
    await interaction.reply({
      content: `you do not have any numberhumans, please play NumberDex first.`,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const seen = new Set();
  let filtered = showDuplicates ? realNumbers : realNumbers.filter((value) => {
    const human = Numberhumans.get(value.id).expect("for the numberhuman to exist");
    if (seen.has(human.name)) {
      duplicateCounts.set(human.name, (duplicateCounts.get(human.name) ?? 0) + 1);
      return false;
    }
    seen.add(human.name);
    return true;
  })

  if (sortingOrder === NumberhumanSortingOrder.ByDuplicates) {
    filtered = filtered.toSorted((a, b) => {
      const [humanA, humanB] = [Numberhumans.get(a.id).unwrap(), Numberhumans.get(b.id).unwrap()];
      return (duplicateCounts.get(humanB.name) ?? 0) - (duplicateCounts.get(humanA.name) ?? 0);
    })
  }

  const numberhumanChunk = showDuplicates ? 25 : 15;
  const paginatedContent = new PaginatedMessage();

  for (let i = 0; i < filtered.length; i += numberhumanChunk) {
    paginatedContent.addPageContent(createCollectionMessage(user, Math.floor(i / numberhumanChunk) + 1, filtered, numberhumanChunk))
  }

  await paginatedContent.run(interaction);
}
