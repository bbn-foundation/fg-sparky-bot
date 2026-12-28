import { NumberhumanInfo } from "#stores-types";
import type { Rarities } from "#utils/types.ts";
import { Command } from "commander";
import { copyFile } from "node:fs/promises";

const command = new Command()
  .requiredOption("-r, --rarity <rarity>")
  .requiredOption("-h, --hp <hp>")
  .requiredOption("-a, --attack <atk>")
  .option("-s, --spoiler")
  .option("-A, --ability [ability]")
  .argument("<file>");

command.parse(process.argv);

const args = command.opts<{
  rarity: string;
  artist: string;
  hp: string;
  attack: string;
  ability: string;
  spoiler?: string;
}>();

const file = String(command.processedArgs[0]);

const fileExtension = file.slice(file.lastIndexOf("."));
const numberUUID = crypto.randomUUID();
const newFilePath = `numbers/humans/${args.rarity}/${numberUUID}${fileExtension}`;
await copyFile(file, newFilePath);
await Bun.file(file).delete();

const numberhumanName = file.slice(file.lastIndexOf("/") + 1).slice(0, -fileExtension.length);

const hasher = new Bun.CryptoHasher("blake2b512");
hasher.update(numberhumanName.toLowerCase());

const numberhumanData: NumberhumanInfo = {
  uuid: numberUUID,
  name: numberhumanName,
  // oxlint-disable-next-line no-unsafe-type-assertion
  rarity: args.rarity as Rarities,
  hashedName: hasher.digest("hex"),
  image: newFilePath,
  baseHP: Math.trunc(Number(args.hp)),
  baseATK: Math.trunc(Number(args.attack)),
  ability: args.ability ?? null,
  isSpoilered: Boolean(args.spoiler)
};

const json = NumberhumanInfo.array().parse(await Bun.file("numbers/numberhumans.json").json());
json.push(numberhumanData);

await Bun.write("numbers/numberhumans.json", JSON.stringify(json, null, 2));

console.log(`Added numberhuman ${numberhumanData.name} into numberhumans.json`);
