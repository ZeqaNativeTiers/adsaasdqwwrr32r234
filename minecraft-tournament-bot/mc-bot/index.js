require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits, MessageFlags,
} = require('discord.js');

const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { registrationOpen: true, players: [] };
  }
}
function saveData(d) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
}

// Fetch a Bedrock skin image URL from GeyserMC's public API.
// Returns a URL string (PNG) or null if not found.
async function getBedrockSkinUrl(gamertag) {
  try {
    const xuidRes = await fetch(
      `https://api.geysermc.org/v2/xbox/xuid/${encodeURIComponent(gamertag)}`
    );
    if (!xuidRes.ok) return null;
    const xuidJson = await xuidRes.json();
    const xuid = xuidJson.xuid;
    if (!xuid) return null;

    const skinRes = await fetch(`https://api.geysermc.org/v2/skin/${xuid}`);
    if (!skinRes.ok) return null;
    const skinJson = await skinRes.json();
    if (skinJson && skinJson.texture_id) {
      return `https://textures.minecraft.net/texture/${skinJson.texture_id}`;
    }
    return null;
  } catch (e) {
    console.error('Skin lookup failed:', e);
    return null;
  }
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('clientReady', c => {
  console.log(`Logged in as ${c.user.tag}`);
});
// Backwards compat for older discord.js event name
client.once('ready', c => {
  console.log(`Logged in as ${c.user.tag}`);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const data = loadData();

  try {
    if (interaction.commandName === 'register') {
      if (!data.registrationOpen) {
        return interaction.reply({
          content: '🚫 Registrations are currently **closed** by the administrators.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const ign = interaction.options.getString('ign', true).trim();
      const region = interaction.options.getString('region', true).trim().toUpperCase();

      // Prevent duplicates per user
      if (data.players.some(p => p.userId === interaction.user.id)) {
        return interaction.reply({
          content: '⚠️ You are already registered. Ask an admin if you need to change your entry.',
          flags: MessageFlags.Ephemeral,
        });
      }
      if (data.players.some(p => p.ign.toLowerCase() === ign.toLowerCase())) {
        return interaction.reply({
          content: `⚠️ The IGN **${ign}** is already registered by someone else.`,
          flags: MessageFlags.Ephemeral,
        });
      }

      await interaction.deferReply();

      const skinUrl = await getBedrockSkinUrl(ign);

      data.players.push({
        userId: interaction.user.id,
        discordTag: interaction.user.tag,
        ign,
        region,
        registeredAt: new Date().toISOString(),
      });
      saveData(data);

      const embed = new EmbedBuilder()
        .setColor(0x22c55e) // green
        .setAuthor({ name: '✅ Registered Successfully' })
        .setTitle(`${ign}`)
        .setDescription('Your entry has been recorded for the **Bedrock** tournament.')
        .addFields(
          { name: 'In-Game Name', value: `\`${ign}\``, inline: true },
          { name: 'Region', value: `\`${region}\``, inline: true },
          { name: 'Edition', value: '`Bedrock`', inline: true },
          { name: 'Discord', value: `<@${interaction.user.id}>`, inline: false },
        )
        .setFooter({ text: 'Minecraft Bedrock Tournament' })
        .setTimestamp();

      if (skinUrl) {
        embed.setThumbnail(skinUrl);
      } else {
        embed.setFooter({ text: 'Skin not found for this IGN — entry saved anyway.' });
      }

      return interaction.editReply({ embeds: [embed] });
    }

    if (interaction.commandName === 'registration') {
      const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);
      if (!isAdmin) {
        return interaction.reply({
          content: '⛔ You are not allowed to controll it.',
          flags: MessageFlags.Ephemeral,
        });
      }
      const state = interaction.options.getString('state', true);
      data.registrationOpen = state === 'on';
      saveData(data);

      const embed = new EmbedBuilder()
        .setColor(data.registrationOpen ? 0x22c55e : 0xef4444)
        .setTitle(data.registrationOpen ? '🟢 Registrations OPEN' : '🔴 Registrations CLOSED')
        .setDescription(
          data.registrationOpen
            ? 'Players can now use `/register` to join the tournament.'
            : 'Nobody can register until an admin re-opens registrations.'
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (interaction.commandName === 'registrations') {
      if (data.players.length === 0) {
        return interaction.reply({
          content: 'No one has registered yet.',
        });
      }

      const lines = data.players.map((p, i) =>
        `\`${String(i + 1).padStart(2, '0')}\` • **${p.ign}**  —  ${p.region}  —  <@${p.userId}>`
      );

      // Chunk to fit embed description limit (4096 chars)
      const chunks = [];
      let buf = '';
      for (const line of lines) {
        if ((buf + '\n' + line).length > 3900) {
          chunks.push(buf);
          buf = line;
        } else {
          buf = buf ? buf + '\n' + line : line;
        }
      }
      if (buf) chunks.push(buf);

      const embeds = chunks.map((c, i) =>
        new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle(i === 0 ? `Registered Players (${data.players.length})` : `Continued…`)
          .setDescription(c)
          .setFooter({ text: data.registrationOpen ? 'Registrations are OPEN' : 'Registrations are CLOSED' })
      );

      return interaction.reply({ embeds: embeds.slice(0, 10) });
    }
  } catch (err) {
    console.error(err);
    if (interaction.deferred || interaction.replied) {
      interaction.editReply('Something went wrong. Please try again.').catch(() => {});
    } else {
      interaction.reply({ content: 'Something went wrong. Please try again.', flags: MessageFlags.Ephemeral }).catch(() => {});
    }
  }
});

if (!process.env.DISCORD_TOKEN) {
  console.error('DISCORD_TOKEN missing in .env');
  process.exit(1);
}
client.login(process.env.DISCORD_TOKEN);
