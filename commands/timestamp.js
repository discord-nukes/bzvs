const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timestamp')
    .setDescription('Generate a Discord timestamp')
    .addStringOption((opt) =>
      opt.setName('date').setDescription('Date, e.g. 2026-12-25').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('time').setDescription('Time, e.g. 14:30 (24hr, defaults to 00:00)').setRequired(false)
    )
    .addStringOption((opt) =>
      opt
        .setName('style')
        .setDescription('Display style')
        .setRequired(false)
        .addChoices(
          { name: 'Short Time (16:20)', value: 't' },
          { name: 'Long Time (16:20:30)', value: 'T' },
          { name: 'Short Date (04/16/2026)', value: 'd' },
          { name: 'Long Date (April 16, 2026)', value: 'D' },
          { name: 'Short Date/Time (default)', value: 'f' },
          { name: 'Long Date/Time', value: 'F' },
          { name: 'Relative (in 2 hours)', value: 'R' }
        )
    ),

  async execute(interaction) {
    const dateStr = interaction.options.getString('date');
    const timeStr = interaction.options.getString('time') || '00:00';
    const style = interaction.options.getString('style') || 'f';

    const combined = new Date(`${dateStr}T${timeStr}:00`);
    if (isNaN(combined.getTime())) {
      await interaction.reply({
        content: '❌ Could not parse that date/time. Use formats like `2026-12-25` and `14:30`.',
        ephemeral: true,
      });
      return;
    }

    const unix = Math.floor(combined.getTime() / 1000);
    const tag = `<t:${unix}:${style}>`;

    await interaction.reply(`${tag}\n\`${tag}\` (copy this to reuse it)`);
  },
};
