const { SlashCommandBuilder } = require('discord.js');

const roasts = [
  "You have the confidence of a WiFi signal at 1 bar. 📶",
  "You're the human version of a loading screen that never finishes. ⏳",
  "I've seen error messages more put-together than you today. 🖥️",
  "You bring everyone so much joy... when you leave the call. 🎉",
  "If laziness was a currency, you'd be a billionaire. 💰",
  "You're proof that even bugs can achieve sentience. 🐛",
  "Your Wi-Fi has better commitment to you than your ex did. 📡",
  "You're the reason the manual has warning labels. ⚠️",
];

module.exports = {
  data: new SlashCommandBuilder().setName('roast').setDescription('Get roasted (all in good fun 😉)'),

  async execute(interaction) {
    const random = roasts[Math.floor(Math.random() * roasts.length)];
    await interaction.reply(`${interaction.user}, ${random}`);
  },
};
