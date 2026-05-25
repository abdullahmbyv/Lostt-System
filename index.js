const { Client, GatewayIntentBits, Partials, EmbedBuilder, SlashCommandBuilder, REST, Routes } = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1508418782840881172';
const GUILD_ID = '1492290721691078788';
const ADMIN_IDS = ['1230194133910425622', '1231237257667678341', '1406737434150043790', '1463378261408223325']; // ضع أيديهاتكم هنا

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMembers
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

// ذاكرة لحفظ الربط
const reactionRoles = new Map();

// تسجيل الأمر
const commands = [
    new SlashCommandBuilder()
        .setName('create-reaction')
        .setDescription('إنشاء رياكشن رول بالصيغة: ايموجي=ايدي الرول')
        .addStringOption(o => o.setName('title').setDescription('العنوان').setRequired(true))
        .addStringOption(o => o.setName('description').setDescription('الوصف').setRequired(true))
        .addStringOption(o => o.setName('roles').setDescription('الروابط (مثال: 💙=123,❤️=456)').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
    try {
        await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
        console.log('Slash commands registered successfully.');
    } catch (err) { console.error(err); }
})();

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'create-reaction') return;
  if (!ADMIN_IDS.includes(interaction.user.id)) return interaction.reply({ content: 'ليس لديك صلاحية', ephemeral: true });

  const title = interaction.options.getString('title');
  const description = interaction.options.getString('description');
  const rolesInput = interaction.options.getString('roles'); 

  const embed = new EmbedBuilder().setTitle(title).setDescription(description).setColor('#0b0f1a');
  const msg = await interaction.channel.send({ embeds: [embed] });

  // معالجة الروابط (ايموجي=رول)
  const pairs = rolesInput.split(',');
  for (const pair of pairs) {
      const [emoji, roleId] = pair.split('=');
      if (emoji && roleId) {
          const cleanEmoji = emoji.trim();
          const cleanRoleId = roleId.trim();
          reactionRoles.set(`${msg.id}-${cleanEmoji}`, cleanRoleId);
          await msg.react(cleanEmoji).catch(() => {});
      }
  }

  await interaction.reply({ content: '✅ تم إنشاء القائمة وربط الإيموجيات بالرولات!', ephemeral: true });
});

// الأحداث الأساسية (Add/Remove)
client.on('messageReactionAdd', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id ? `<:${reaction.emoji.name}:${reaction.emoji.id}>` : reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`) || reactionRoles.get(`${reaction.message.id}-${reaction.emoji.name}`);
  
  if (roleId) {
      const member = await reaction.message.guild.members.fetch(user.id);
      await member.roles.add(roleId).catch(() => {});
  }
});

client.on('messageReactionRemove', async (reaction, user) => {
  if (user.bot) return;
  const emojiKey = reaction.emoji.id ? `<:${reaction.emoji.name}:${reaction.emoji.id}>` : reaction.emoji.name;
  const roleId = reactionRoles.get(`${reaction.message.id}-${emojiKey}`) || reactionRoles.get(`${reaction.message.id}-${reaction.emoji.name}`);
  
  if (roleId) {
      const member = await reaction.message.guild.members.fetch(user.id);
      await member.roles.remove(roleId).catch(() => {});
  }
});

client.login(TOKEN);