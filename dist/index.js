"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const config_1 = require("./config");
const commands_1 = require("./commands");
const deploy_commands_1 = require("./deploy-commands");
const scheduler_1 = require("./scheduler");
const messageCreate_1 = require("./events/messageCreate");
const ticketInteractions_1 = require("./events/ticketInteractions");
const ticket_1 = require("./commands/ticket");
const client = new discord_js_1.Client({
    intents: ["Guilds", "GuildMessages", "DirectMessages", "GuildMembers", "GuildVoiceStates"],
    partials: [discord_js_1.Partials.Channel],
});
client.once(discord_js_1.Events.ClientReady, () => {
    console.log(`Discord bot is ready! 🤖`);
    console.log(`Logged in as ${client.user.tag}!`);
    client.user?.setActivity('Activity', { type: 3 });
    console.log("Started refreshing application (/) commands.");
    (0, deploy_commands_1.deployCommands)();
    console.log("Successfully reloaded application (/) commands.");
    (0, scheduler_1.startScheduledJobs)(client);
    console.log("스케줄러가 시작되었습니다.");
});
client.on(discord_js_1.Events.InteractionCreate, async (interaction) => {
    try {
        if (interaction.isChatInputCommand()) {
            const command = commands_1.commands[interaction.commandName];
            if (!command)
                return;
            await command.execute(interaction).catch(async (error) => {
                console.error(`Error executing command ${interaction.commandName}:`, error);
                const replyMethod = interaction.replied ? 'followUp' : 'reply';
                await interaction[replyMethod]({
                    content: '명령어 실행 중 오류가 발생했습니다.',
                    ephemeral: true
                });
            });
        }
        if (interaction.isStringSelectMenu()) {
            if (interaction.customId === 'create-ticket-menu') {
                await (0, ticketInteractions_1.handleTicketMenuInteraction)(interaction);
            }
        }
        if (interaction.isButton()) {
            if (interaction.customId === 'close-ticket-button') {
                if (interaction.isChatInputCommand()) {
                    await (0, ticket_1.closeTicket)(interaction);
                }
                else {
                    await interaction.deferReply();
                    if (!interaction.guild || !interaction.channel) {
                        await interaction.editReply('이 버튼은 서버의 티켓 채널에서만 사용할 수 있습니다.');
                        return;
                    }
                    const { ticketSystem } = await Promise.resolve().then(() => __importStar(require('./utils/ticketSystem')));
                    const setup = ticketSystem.getSetup(interaction.guild.id);
                    if (!setup) {
                        await interaction.editReply('티켓 시스템이 설정되지 않았습니다.');
                        return;
                    }
                    await interaction.editReply('⏳ 5초 뒤 티켓이 종료됩니다...');
                    const { ChannelType, EmbedBuilder, AttachmentBuilder } = await Promise.resolve().then(() => __importStar(require('discord.js')));
                    const fs = await Promise.resolve().then(() => __importStar(require('fs')));
                    const path = await Promise.resolve().then(() => __importStar(require('path')));
                    const logChannel = await interaction.guild.channels.fetch(setup.logChannel);
                    if (logChannel && logChannel.type === ChannelType.GuildText) {
                        try {
                            const messages = await interaction.channel.messages.fetch({ limit: 100 });
                            const sortedMessages = Array.from(messages.values()).reverse();
                            const channelName = interaction.channel.type === ChannelType.GuildText
                                ? interaction.channel.name
                                : 'Unknown';
                            let logText = `티켓 채널: ${channelName}\n`;
                            logText += `종료 시간: ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}\n`;
                            logText += `=`.repeat(50) + '\n\n';
                            for (const message of sortedMessages) {
                                const timestamp = message.createdAt.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
                                const author = message.author.tag;
                                const content = message.content || '[임베드 또는 첨부 파일]';
                                logText += `[${timestamp}] ${author}: ${content}\n`;
                                if (message.attachments.size > 0) {
                                    message.attachments.forEach(attachment => {
                                        logText += `  └ 첨부: ${attachment.url}\n`;
                                    });
                                }
                            }
                            const tmpDir = path.join(process.cwd(), 'tmp');
                            if (!fs.existsSync(tmpDir)) {
                                fs.mkdirSync(tmpDir, { recursive: true });
                            }
                            const fileName = `ticket-log-${interaction.channel.id}.txt`;
                            const filePath = path.join(tmpDir, fileName);
                            fs.writeFileSync(filePath, logText, 'utf-8');
                            const logEmbed = new EmbedBuilder()
                                .setTitle('📋 티켓 종료')
                                .setDescription(`티켓 **${channelName}**이(가) 종료되었습니다.`)
                                .addFields({ name: '종료자', value: `<@${interaction.user.id}>`, inline: true }, { name: '종료 시간', value: new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }), inline: true })
                                .setColor(0xFF0000)
                                .setTimestamp();
                            const attachment = new AttachmentBuilder(filePath);
                            await logChannel.send({
                                embeds: [logEmbed],
                                files: [attachment]
                            });
                            fs.unlinkSync(filePath);
                        }
                        catch (error) {
                            console.error('Error saving ticket log:', error);
                        }
                    }
                    await new Promise(resolve => setTimeout(resolve, 5000));
                    ticketSystem.closeTicket(interaction.guild.id, interaction.channel.id);
                    if (interaction.channel.type === ChannelType.GuildText) {
                        await interaction.channel.delete('티켓 종료');
                    }
                }
            }
        }
    }
    catch (error) {
        console.error('Error handling interaction:', error);
    }
});
client.on(discord_js_1.Events.MessageCreate, messageCreate_1.handleMessageCreate);
client.login(config_1.config.DISCORD_TOKEN).then(() => {
    console.log("봇이 시작되었습니다.");
});
