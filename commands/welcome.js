const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType } = require('discord.js');
const store = require('../utils/configStorage');

function buildWelcomeText(template, member) {
  return template
    .split('/n/')
    .join('\n')
    .replaceAll('{user}', `${member}`)
    .replaceAll('{username}', member.user.username)
    .replaceAll('{server}', member.guild.name)
    .replaceAll('{membercount}', `${member.guild.memberCount}`);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Configure the welcome module (role + message on member join)')
    .addSubcommand((sub) =>
      sub
        .setName('setup')
        .setDescription('Set the role to give and the channel/message to post on join')
        .addRoleOption((opt) =>
          opt.setName('role').setDescription('Role to give new members').setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Channel to post the welcome message in')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName('message')
            .setDescription(
              'Welcome message. Use {user}, {username}, {server}, {membercount}, and /n/ for line breaks.'
            )
        )
    )
    .addSubcommand((sub) => sub.setName('test').setDescription('Send a test welcome message for yourself'))
    .addSubcommand((sub) => sub.setName('disable').setDescription('Turn off the welcome module'))
    .addSubcommand((sub) => sub.setName('enable').setDescription('Turn the welcome module back on'))
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the current welcome configuration'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'setup') {
      const role = interaction.options.getRole('role');
      const channel = interaction.options.getChannel('channel');
      const message = interaction.options.getString('message');

      const botMember = interaction.guild.members.me;
      if (role.position >= botMember.roles.highest.position) {
        return interaction.reply({
          content: `I can't assign **${role.name}** — my highest role needs to be positioned above it in Server Settings → Roles.`,
          ephemeral: true,
        });
      }
      if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
        return interaction.reply({
          content: "I don't have the **Manage Roles** permission. Grant it in Server Settings → Roles, or re-invite me with that permission.",
          ephemeral: true,
        });
      }

      const config = store.setWelcomeConfig(guildId, {
        roleId: role.id,
        channelId: channel.id,
        message: message || undefined,
      });

      const embed = new EmbedBuilder()
        .setTitle('✅ Welcome module configured')
        .setColor(0x57f287)
        .addFields(
          { name: 'Role', value: `${role}`, inline: true },
          { name: 'Channel', value: `${channel}`, inline: true },
          { name: 'Message template', value: config.message }
        );
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === 'test') {
      const config = store.getWelcomeConfig(guildId);
      if (!config || !config.channelId) {
        return interaction.reply({
          content: 'Welcome module is not set up yet. Run `/welcome setup` first.',
          ephemeral: true,
        });
      }
      const channel = await interaction.guild.channels.fetch(config.channelId).catch(() => null);
      if (!channel) {
        return interaction.reply({ content: 'The configured welcome channel no longer exists.', ephemeral: true });
      }
      const text = buildWelcomeText(config.message, interaction.member);
      await channel.send(text);
      await interaction.reply({ content: `Test message sent to ${channel}.`, ephemeral: true });
    }

    if (sub === 'disable') {
      const ok = store.disableWelcome(guildId);
      await interaction.reply({
        content: ok ? 'Welcome module disabled.' : 'Welcome module was never set up.',
        ephemeral: true,
      });
    }

    if (sub === 'enable') {
      const ok = store.enableWelcome(guildId);
      await interaction.reply({
        content: ok ? 'Welcome module enabled.' : 'Run `/welcome setup` first to configure it.',
        ephemeral: true,
      });
    }

    if (sub === 'status') {
      const config = store.getWelcomeConfig(guildId);
      if (!config) {
        return interaction.reply({ content: 'Welcome module is not configured yet.', ephemeral: true });
      }
      const role = await interaction.guild.roles.fetch(config.roleId).catch(() => null);
      const channel = await interaction.guild.channels.fetch(config.channelId).catch(() => null);
      const embed = new EmbedBuilder()
        .setTitle('Welcome module status')
        .setColor(config.enabled ? 0x57f287 : 0xed4245)
        .addFields(
          { name: 'Enabled', value: config.enabled ? 'Yes' : 'No', inline: true },
          { name: 'Role', value: role ? `${role}` : '⚠️ role no longer exists', inline: true },
          { name: 'Channel', value: channel ? `${channel}` : '⚠️ channel no longer exists', inline: true },
          { name: 'Message template', value: config.message }
        );
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};

module.exports.buildWelcomeText = buildWelcomeText;
