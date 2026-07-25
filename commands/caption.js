const { SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('canvas');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('caption')
    .setDescription('Overlay text on an image (meme captioning)')
    .addAttachmentOption((opt) => opt.setName('image').setDescription('Image to caption').setRequired(true))
    .addStringOption((opt) => opt.setName('text').setDescription('Caption text').setRequired(true)),

  async execute(interaction) {
    const attachment = interaction.options.getAttachment('image');
    const text = interaction.options.getString('text');

    if (!attachment.contentType || !attachment.contentType.startsWith('image/')) {
      await interaction.reply({ content: '❌ Please upload a valid image file.', ephemeral: true });
      return;
    }

    await interaction.deferReply();

    try {
      const img = await loadImage(attachment.url);
      const barHeight = Math.max(60, Math.floor(img.height * 0.15));
      const canvas = createCanvas(img.width, img.height + barHeight);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, barHeight);
      ctx.drawImage(img, 0, barHeight);

      let fontSize = Math.floor(barHeight * 0.4);
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      do {
        ctx.font = `bold ${fontSize}px sans-serif`;
        fontSize -= 2;
      } while (ctx.measureText(text).width > canvas.width - 20 && fontSize > 10);

      ctx.fillText(text, canvas.width / 2, barHeight / 2, canvas.width - 20);

      const buffer = canvas.toBuffer('image/png');
      const file = new AttachmentBuilder(buffer, { name: 'caption.png' });

      await interaction.editReply({ files: [file] });
    } catch (err) {
      await interaction.editReply(`❌ Failed to caption image: ${err.message}`);
    }
  },
};
