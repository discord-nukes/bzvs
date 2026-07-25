const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { loadLastfmLinks } = require('../utils/lastfmStorage');

const LASTFM_API_KEY = process.env.LASTFM_API_KEY;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription("Show what you're (or another user is) listening to on Last.fm")
    .addUserOption((opt) => opt.setName('user').setDescription('Whose Last.fm to check').setRequired(false)),

  async execute(interaction) {
    if (!LASTFM_API_KEY) {
      await interaction.reply({
        content: '❌ Last.fm is not configured yet. Get a free API key at https://www.last.fm/api/account/create and set LASTFM_API_KEY in your .env.',
        ephemeral: true,
      });
      return;
    }

    const targetUser = interaction.options.getUser('user') || interaction.user;
    const links = loadLastfmLinks();
    const lastfmUsername = links[targetUser.id];

    if (!lastfmUsername) {
      await interaction.reply({
        content: `❌ ${targetUser.id === interaction.user.id ? "You haven't" : `${targetUser.username} hasn't`} linked a Last.fm account. Use \`/fmset\` first.`,
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      const url = `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&user=${encodeURIComponent(
        lastfmUsername
      )}&api_key=${LASTFM_API_KEY}&format=json&limit=1`;
      const res = await fetch(url);
      const data = await res.json();

      const track = data?.recenttracks?.track?.[0];
      if (!track) {
        await interaction.editReply(`❌ No recent tracks found for \`${lastfmUsername}\`.`);
        return;
      }

      const nowPlaying = track['@attr']?.nowplaying === 'true';
      const embed = new EmbedBuilder()
        .setTitle(nowPlaying ? '🎧 Now Playing' : '🎧 Last Played')
        .setDescription(`**${track.name}**\nby ${track.artist['#text']}\non *${track.album['#text'] || 'Unknown Album'}*`)
        .setColor(0xd51007)
        .setFooter({ text: `Last.fm: ${lastfmUsername}` });

      const albumArt = track.image?.find((img) => img.size === 'extralarge')?.['#text'];
      if (albumArt) embed.setThumbnail(albumArt);

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`❌ Last.fm lookup failed: ${err.message}`);
    }
  },
};
