const { Client, GatewayIntentBits } = require('discord.js');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const TARGET_CHANNEL = process.env.TARGET_CHANNEL_NAME || 'gex-stream';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

function parseMessage(content) {
  const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
  const result = {
    gex_oi: null,
    gex_vol: null,
    spot: null,
    major_negative: null,
    major_positive: null,
    zero_gamma: null
  };

  for (const line of lines) {
    const parts = line.split('|').map(p => p.trim());
    if (parts.length !== 2) continue;
    const label = parts[0].toLowerCase();
    const value = parseFloat(parts[1]);
    if (isNaN(value)) continue;

    if (label === 'gex by oi')      result.gex_oi = value;
    if (label === 'gex by volume')  result.gex_vol = value;
    if (label === 'spot')           result.spot = value;
    if (label === 'major negative') result.major_negative = value;
    if (label === 'major positive') result.major_positive = value;
    if (label === 'zero gamma')     result.zero_gamma = value;
  }

  return Object.values(result).some(v => v !== null) ? result : null;
}

client.once('ready', () => {
  console.log(`Bot online: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot) return;
    if (!message.guild) return;
    if (message.channel.name !== TARGET_CHANNEL) return;
    if (!message.content?.trim()) return;

    const parsed = parseMessage(message.content);
    if (!parsed) return;

    await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed)
    });

    console.log('Sent to n8n:', parsed);
  } catch (err) {
    console.error('Error:', err.message);
  }
});

client.login(DISCORD_TOKEN);
