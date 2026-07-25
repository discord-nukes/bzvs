const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roblox')
    .setDescription('Look up a public Roblox profile')
    .addStringOption((opt) => opt.setName('username').setDescription('Roblox username').setRequired(true)),

  async execute(interaction) {
    const username = interaction.options.getString('username');
    await interaction.deferReply();

    try {
      const lookupRes = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [username], excludeBannedUsers: false }),
      });
      const lookupData = await lookupRes.json();

      if (!lookupData.data || lookupData.data.length === 0) {
        await interaction.editReply(`❌ No Roblox user found with username \`${username}\`.`);
        return;
      }

      const user = lookupData.data[0];

      const [detailsRes, avatarRes] = await Promise.all([
        fetch(`https://users.roblox.com/v1/users/${user.id}`),
        fetch(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${user.id}&size=420x420&format=Png&isCircular=false`),
      ]);
      const details = await detailsRes.json();
      const avatarData = await avatarRes.json();
      const avatarUrl = avatarData?.data?.[0]?.imageUrl;

      const embed = new EmbedBuilder()
        .setTitle(`${details.displayName} (@${details.name})`)
        .setURL(`https://www.roblox.com/users/${user.id}/profile`)
        .setDescription(details.description ? details.description.slice(0, 300) : '*No bio set.*')
        .addFields(
          { name: 'User ID', value: `${user.id}`, inline: true },
          { name: 'Created', value: new Date(details.created).toDateString(), inline: true },
          { name: 'Banned', value: details.isBanned ? 'Yes' : 'No', inline: true }
        )
        .setColor(0x00a2ff);

      if (avatarUrl) embed.setThumbnail(avatarUrl);

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`❌ Roblox lookup failed: ${err.message}`);
    }
  },
};
