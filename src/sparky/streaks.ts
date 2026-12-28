import { UserProfile } from "#db";
import { Logger } from "#utils/logger.ts";
import { getGainFromDifficulty } from "#utils/numbers.ts";
import { Collection } from "discord.js";

export class StreakCollection extends Collection<string, number> {
  appendStreak(id: string, guildId: string): this {
    // just checked if the key exists

    if (this.has(`${id}.${guildId}`)) {
      return this.set(`${id}.${guildId}`, this.get(`${id}.${guildId}`)! + 1);
    }
    return this.set(`${id}.${guildId}`, 1);
  }

  resetStreak(id: string, guildId: string): this {
    this.delete(`${id}.${guildId}`);
    return this;
  }

  getTokenGain(
    userId: string,
    guildId: string,
    difficulty: "easy" | "medium" | "hard" | "legendary",
  ): number {
    let streakGain = Math.min(1 + (this.get(`${userId}.${guildId}`) ?? 0) / 20, 1.5);
    return Math.round(getGainFromDifficulty(difficulty) * streakGain);
  }

  override async clear(): Promise<void> {
    Logger.info("saving player's best streaks into database");
    await Promise.all(
      this.map(async (streak, id) => {
        const user = await UserProfile.findOneBy({
          id: id.split(".")[0]!,
          guildId: id.split(".")[1]!,
        });
        if (!user) return;

        user.bestStreak = Math.max(user.bestStreak, streak);
        // no that's how the map function works
        // oxlint-disable-next-line typescript/consistent-return
        return user.save();
      }),
      // oxlint-disable-next-line promise/always-return
    ).then(() => {
      super.clear();
    });
  }
}
