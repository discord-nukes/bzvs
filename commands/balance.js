const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { loadData, saveData, getUser } = require('../utils/economyStorage');

module.exports = {
  data: new SlashCommandBuilder().setName('balance').setDescription('Check your wallet and bank balance'),

  async execute(interaction) {
    const data = loadData();
    const user = getUser(data, interaction.user.id);
    saveData(data);

    const embed = new EmbedBuilder()
      .setTitle(`💰 ${interaction.user.username}'s Balance`)
      .addFields(
        { name: 'Wallet', value: `${user.balance} coins`, inline: true },
        { name: 'Bank', value: `${user.bank} coins`, inline: true }
      )
      .setColor(0xffd700);

    await interaction.reply({ embeds: [embed] });
  },
};
