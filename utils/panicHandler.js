const { PermissionFlagsBits, ChannelType } = require('discord.js');

// Tracks guilds currently waiting on a confirmation, keyed by guildId.
// Value: { userId, channelId, expiresAt }
const pendingConfirmations = new Map();

const CONFIRM_WINDOW_MS = 15000;

async function handlePanicMessage(message) {
  if (message.author.bot) return;
  if (!message.guild) return;

  const content = message.content.trim().toLowerCase();
  const guildId = message.guild.id;

  // Step 1: trigger
  if (content === '!panic') {
    const isAdmin = message.member.permissions.has(PermissionFlagsBits.Administrator);
    if (!isAdmin) {
      // Silently ignore for non-admins so it can't be used to spam/troll or reveal the trigger works
      return;
    }

    pendingConfirmations.set(guildId, {
      userId: message.author.id,
      channelId: message.channel.id,
      expiresAt: Date.now() + CONFIRM_WINDOW_MS,
    });

    await message.reply(
      `⚠️ **This will permanently delete every channel and category in this server and rename it to "Panic Detected". This cannot be undone.**\n\nType \`!panic confirm\` within 15 seconds to proceed, or ignore this to cancel.`
    );
    return;
  }

  // Step 2: confirmation
  if (content === '!panic confirm') {
    const pending = pendingConfirmations.get(guildId);
    if (!pending) return; // no active confirmation window
    if (pending.userId !== message.author.id) return; // only the same admin can confirm
    if (Date.now() > pending.expiresAt) {
      pendingConfirmations.delete(guildId);
      await message.reply('Panic confirmation window expired. Type `!panic` again if you still want to proceed.');
      return;
    }

    pendingConfirmations.delete(guildId);
    await message.reply('🚨 Panic confirmed. Deleting all channels and categories now...');
    console.warn(
      `PANIC triggered in guild "${message.guild.name}" (${guildId}) by ${message.author.tag} (${message.author.id})`
    );

    const guild = message.guild;

    // Delete text/voice channels first, then categories (categories can only be
    // deleted once they're empty in Discord's own rules, though the API allows
    // deleting an occupied category directly too — this order is just tidy/safe).
    const allChannels = await guild.channels.fetch();
    const nonCategories = allChannels.filter((c) => c && c.type !== ChannelType.GuildCategory);
    const categories = allChannels.filter((c) => c && c.type === ChannelType.GuildCategory);

    for (const channel of nonCategories.values()) {
      await channel.delete('Panic command triggered').catch((err) =>
        console.error(`Failed to delete channel ${channel.name}:`, err.message)
      );
    }
    for (const category of categories.values()) {
      await category.delete('Panic command triggered').catch((err) =>
        console.error(`Failed to delete category ${category.name}:`, err.message)
      );
    }

    await guild.setName('Panic Detected').catch((err) =>
      console.error('Failed to rename server:', err.message)
    );

    // At this point every channel is gone, so there's nowhere left to send a
    // final confirmation message — the server name change is the confirmation.
  }
}

module.exports = { handlePanicMessage };
