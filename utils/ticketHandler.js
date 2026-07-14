const {
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
} = require('discord.js');
const store = require('./ticketStorage');

function ticketControlsRow(claimed) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_claim')
      .setLabel(claimed ? 'Claimed' : 'Claim')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('🙋')
      .setDisabled(claimed),
    new ButtonBuilder().setCustomId('ticket_close').setLabel('Close Ticket').setStyle(ButtonStyle.Danger).setEmoji('🔒')
  );
}

async function handleOpenTicket(interaction) {
  const guild = interaction.guild;
  const config = store.getConfig(guild.id);

  if (!config || !config.supportRoleId || !config.categoryId) {
    return interaction.reply({
      content: 'The ticket system is not fully configured yet. Ask an admin to run `/ticket-setup config`.',
      ephemeral: true,
    });
  }

  const botMember = guild.members.me;
  if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return interaction.reply({
      content: "I don't have the Manage Channels permission needed to create ticket channels.",
      ephemeral: true,
    });
  }

  const number = store.nextTicketNumber(guild.id);
  const channelName = `ticket-${String(number).padStart(4, '0')}`;

  const category = await guild.channels.fetch(config.categoryId).catch(() => null);

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: category ? category.id : undefined,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: interaction.user.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
      },
      {
        id: config.supportRoleId,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
      },
    ],
  });

  store.createTicket(channel.id, {
    guildId: guild.id,
    userId: interaction.user.id,
    claimedBy: null,
    ticketNumber: number,
  });

  const embed = new EmbedBuilder()
    .setTitle(`Ticket #${number}`)
    .setDescription(
      `Hi ${interaction.user}, thanks for opening a ticket. Please describe your issue and a member of <@&${config.supportRoleId}> will be with you shortly.`
    )
    .setColor(0x5865f2);

  await channel.send({ content: `${interaction.user} <@&${config.supportRoleId}>`, embeds: [embed], components: [ticketControlsRow(false)] });
  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

async function handleClaimTicket(interaction) {
  const ticket = store.getTicket(interaction.channel.id);
  if (!ticket) {
    return interaction.reply({ content: 'This channel is not an active ticket.', ephemeral: true });
  }

  const config = store.getConfig(interaction.guild.id);
  const isSupport = config && interaction.member.roles.cache.has(config.supportRoleId);
  const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.ManageGuild);
  if (!isSupport && !isAdmin) {
    return interaction.reply({ content: 'Only support team members can claim tickets.', ephemeral: true });
  }

  if (ticket.claimedBy) {
    return interaction.reply({ content: 'This ticket has already been claimed.', ephemeral: true });
  }

  store.updateTicket(interaction.channel.id, { claimedBy: interaction.user.id });

  await interaction.reply(`🙋 Ticket claimed by ${interaction.user}.`);
  await interaction.message.edit({ components: [ticketControlsRow(true)] }).catch(() => {});
}

async function handleCloseTicket(interaction) {
  const ticket = store.getTicket(interaction.channel.id);
  if (!ticket) {
    return interaction.reply({ content: 'This channel is not an active ticket.', ephemeral: true });
  }

  const config = store.getConfig(interaction.guild.id);
  const isSupport = config && interaction.member.roles.cache.has(config.supportRoleId);
  const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.ManageGuild);
  const isOwner = ticket.userId === interaction.user.id;
  if (!isSupport && !isAdmin && !isOwner) {
    return interaction.reply({ content: "You don't have permission to close this ticket.", ephemeral: true });
  }

  await interaction.reply('🔒 Closing this ticket and saving a transcript...');

  // Build a plain-text transcript from the channel's message history
  const messages = await interaction.channel.messages.fetch({ limit: 100 });
  const sorted = Array.from(messages.values()).reverse();
  const lines = sorted.map((m) => {
    const time = m.createdAt.toISOString().replace('T', ' ').slice(0, 19);
    const content = m.content || '[embed/attachment/no text content]';
    return `[${time}] ${m.author.tag}: ${content}`;
  });
  const transcriptText = lines.join('\n') || 'No messages were sent in this ticket.';

  if (config && config.transcriptChannelId) {
    const logChannel = await interaction.guild.channels.fetch(config.transcriptChannelId).catch(() => null);
    if (logChannel) {
      const attachment = new AttachmentBuilder(Buffer.from(transcriptText, 'utf8'), {
        name: `ticket-${ticket.ticketNumber}-transcript.txt`,
      });
      const openedBy = await interaction.guild.members.fetch(ticket.userId).catch(() => null);
      const embed = new EmbedBuilder()
        .setTitle(`Ticket #${ticket.ticketNumber} closed`)
        .setColor(0xed4245)
        .addFields(
          { name: 'Opened by', value: openedBy ? `${openedBy}` : `<@${ticket.userId}>`, inline: true },
          { name: 'Closed by', value: `${interaction.user}`, inline: true },
          { name: 'Claimed by', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'Nobody', inline: true }
        );
      await logChannel.send({ embeds: [embed], files: [attachment] }).catch((err) =>
        console.error('Failed to post transcript:', err)
      );
    }
  }

  store.deleteTicket(interaction.channel.id);

  // Give people a few seconds to see the close message before the channel vanishes
  setTimeout(() => {
    interaction.channel.delete('Ticket closed').catch((err) => console.error('Failed to delete ticket channel:', err));
  }, 5000);
}

async function handleTicketButton(interaction) {
  if (interaction.customId === 'ticket_open') return handleOpenTicket(interaction);
  if (interaction.customId === 'ticket_claim') return handleClaimTicket(interaction);
  if (interaction.customId === 'ticket_close') return handleCloseTicket(interaction);
}

module.exports = { handleTicketButton };
