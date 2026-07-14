const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const store = require('../utils/tagStorage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tag')
    .setDescription('Create, search, and manage server tags (saved snippets)')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Create or update a tag')
        .addStringOption((opt) =>
          opt.setName('name').setDescription('Tag name').setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName('content').setDescription('Tag content').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('get')
        .setDescription('Show a tag by exact name')
        .addStringOption((opt) =>
          opt.setName('name').setDescription('Tag name').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('search')
        .setDescription('Search tags by keyword')
        .addStringOption((opt) =>
          opt.setName('query').setDescription('Search term').setRequired(true)
        )
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List all tags in this server'))
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a tag')
        .addStringOption((opt) =>
          opt.setName('name').setDescription('Tag name').setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'add') {
      const name = interaction.options.getString('name');
      const content = interaction.options.getString('content');
      const updated = store.addTag(guildId, name, content, interaction.user.id);
      await interaction.reply({
        content: `${updated ? 'Updated' : 'Created'} tag \`${name}\`.`,
        ephemeral: true,
      });
    }

    if (sub === 'get') {
      const name = interaction.options.getString('name');
      const tag = store.getTag(guildId, name);
      if (!tag) {
        return interaction.reply({ content: `No tag named \`${name}\` found.`, ephemeral: true });
      }
      const embed = new EmbedBuilder().setTitle(tag.name).setDescription(tag.content).setColor(0x5865f2);
      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'search') {
      const query = interaction.options.getString('query');
      const results = store.searchTags(guildId, query);
      if (results.length === 0) {
        return interaction.reply({
          content: `No tags matched \`${query}\`.`,
          ephemeral: true,
        });
      }
      const embed = new EmbedBuilder()
        .setTitle(`Tags matching "${query}"`)
        .setDescription(results.slice(0, 15).map((t) => `**${t.name}** — ${t.content.slice(0, 80)}`).join('\n'))
        .setColor(0x5865f2)
        .setFooter({ text: `${results.length} result(s)` });
      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'list') {
      const tags = store.listTags(guildId);
      if (tags.length === 0) {
        return interaction.reply({ content: 'No tags have been created yet.', ephemeral: true });
      }
      const embed = new EmbedBuilder()
        .setTitle('All tags')
        .setDescription(tags.map((t) => `\`${t.name}\``).join(', '))
        .setColor(0x5865f2);
      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'delete') {
      const name = interaction.options.getString('name');
      const tag = store.getTag(guildId, name);
      if (!tag) {
        return interaction.reply({ content: `No tag named \`${name}\` found.`, ephemeral: true });
      }
      // Only allow the tag creator or a moderator to delete it
      const isCreator = tag.createdBy === interaction.user.id;
      const isMod = interaction.member.permissions.has(PermissionFlagsBits.ManageMessages);
      if (!isCreator && !isMod) {
        return interaction.reply({
          content: 'Only the tag creator or a moderator can delete this tag.',
          ephemeral: true,
        });
      }
      store.deleteTag(guildId, name);
      await interaction.reply({ content: `Deleted tag \`${name}\`.`, ephemeral: true });
    }
  },
};
