const { SlashCommandBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

const heistOutcomesWin = [
  "cracked the vault in record time and made it out clean! 🏦💰",
  "disabled the alarms and walked out with bags of cash! 🎉",
  "found the safe unguarded and hit the jackpot! 💎",
];
const heistOutcomesLose = [
  "tripped the silent alarm and got caught! 🚨",
  "got cornered by security and had to drop everything! 👮",
  "the vault door slammed shut mid-heist! 😱",
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('heist')
    .setDescription('Attempt a high-stakes bank heist (big risk, big reward)'),

  async execute(interaction) {
    const data = loadData();
    const user = getUser(data, interaction.user.id);
    const now = Date.now();
    const cooldown = 2 * 60 * 60 * 1000; // 2 hours

    if (now - user.lastHeist < cooldown) {
      const remaining = Math.ceil((cooldown - (now - user.lastHeist)) / 60000);
      await interaction.reply({ content: `⏳ The vault's on high alert. Wait ${remaining} more minute(s).`, ephemeral: true });
      return;
    }

    user.lastHeist = now;
    const success = Math.random() < 0.4; // harder, bigger payout

    if (success) {
      const reward = Math.floor(Math.random() * 800) + 200; // 200-1000
      user.balance += reward;
      saveData(data);
      const line = heistOutcomesWin[Math.floor(Math.random() * heistOutcomesWin.length)];
      await interaction.reply(`🏦 You ${line} You earned **${reward} coins**!`);
    } else {
      const penalty = Math.min(user.balance, Math.floor(Math.random() * 200) + 50);
      user.balance -= penalty;
      saveData(data);
      const line = heistOutcomesLose[Math.floor(Math.random() * heistOutcomesLose.length)];
      await interaction.reply(`🚨 You ${line} You lost **${penalty} coins**!`);
    }
  },
};
