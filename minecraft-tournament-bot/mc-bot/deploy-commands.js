require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('register')
    .setDescription('Register for the Minecraft Bedrock tournament')
    .addStringOption(o =>
      o.setName('ign').setDescription('Your Bedrock in-game name').setRequired(true))
    .addStringOption(o =>
      o.setName('region').setDescription('Your region (e.g. ASIA, EU, NA)').setRequired(true))
    .toJSON(),

  new SlashCommandBuilder()
    .setName('registration')
    .setDescription('Open or close tournament registrations (Admin only)')
    .addStringOption(o =>
      o.setName('state').setDescription('On = open, Off = closed').setRequired(true)
        .addChoices({ name: 'On', value: 'on' }, { name: 'Off', value: 'off' }))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .toJSON(),

  new SlashCommandBuilder()
    .setName('registrations')
    .setDescription('Show everyone who has registered')
    .toJSON(),
];

(async () => {
  const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
  if (!DISCORD_TOKEN || !CLIENT_ID) {
    console.error('Missing DISCORD_TOKEN or CLIENT_ID in .env');
    process.exit(1);
  }
  const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
  try {
    if (GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
      console.log(`Registered ${commands.length} guild commands for ${GUILD_ID}.`);
    } else {
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
      console.log(`Registered ${commands.length} global commands (can take up to 1 hour to appear).`);
    }
  } catch (err) {
    console.error(err);
  }
})();
