const { SlashCommandBuilder } = require('discord.js');
const { loadLastfmLinks, saveLastfmLinks } = require('../utils/lastfmStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('fmset')
    .setDescription('Link your Last.fm username')
    .addStringOption((opt) => opt.setName('username').setDescription('Your Last.fm username').setRequired(true)),

  async execute(interaction) {
    const username = interaction.options.getString('username');
    const links = loadLastfmLinks();
    links[interaction.user.id] = username;
    saveLastfmLinks(links);

    await interaction.reply(`✅ Linked your Last.fm account as \`${username}\`.`);
  },
};
