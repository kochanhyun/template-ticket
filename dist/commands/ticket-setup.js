"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const builders_1 = require("@discordjs/builders");
const discord_js_1 = require("discord.js");
const ticketSystem_1 = require("../utils/ticketSystem");
exports.data = new builders_1.SlashCommandBuilder()
    .setName('ticket-setup')
    .setNameLocalization('ko', '티켓-설정')
    .setDescription('Setup the ticket system.')
    .setDescriptionLocalization('ko', '1:1 문의 티켓 시스템을 설정합니다.')
    .setDefaultMemberPermissions(discord_js_1.PermissionFlagsBits.Administrator)
    .addChannelOption(option => option
    .setName('panel-channel')
    .setNameLocalization('ko', '패널-채널')
    .setDescription('Channel to send the ticket panel.')
    .setDescriptionLocalization('ko', '문의하기 버튼/드롭다운을 보낼 채널')
    .addChannelTypes(discord_js_1.ChannelType.GuildText)
    .setRequired(true))
    .addRoleOption(option => option
    .setName('staff-role')
    .setNameLocalization('ko', '스태프-역할')
    .setDescription('Staff role to manage tickets.')
    .setDescriptionLocalization('ko', '생성된 모든 티켓을 열람하고 관리할 스태프 역할')
    .setRequired(true))
    .addChannelOption(option => option
    .setName('category-parent')
    .setNameLocalization('ko', '카테고리-부모')
    .setDescription('Category where ticket channels will be created.')
    .setDescriptionLocalization('ko', '생성된 티켓 채널들이 위치할 카테고리')
    .addChannelTypes(discord_js_1.ChannelType.GuildCategory)
    .setRequired(true))
    .addChannelOption(option => option
    .setName('log-channel')
    .setNameLocalization('ko', '로그-채널')
    .setDescription('Channel to send ticket logs.')
    .setDescriptionLocalization('ko', '종료된 티켓의 대화 내용(로그)을 보낼 채널')
    .addChannelTypes(discord_js_1.ChannelType.GuildText)
    .setRequired(true));
async function execute(interaction) {
    if (!interaction.guild) {
        await interaction.reply({
            content: '이 명령어는 서버에서만 사용할 수 있습니다.',
            ephemeral: true
        });
        return;
    }
    const panelChannel = interaction.options.getChannel('panel-channel', true);
    const staffRole = interaction.options.getRole('staff-role', true);
    const categoryParent = interaction.options.getChannel('category-parent', true);
    const logChannel = interaction.options.getChannel('log-channel', true);
    ticketSystem_1.ticketSystem.setSetup(interaction.guild.id, {
        panelChannel: panelChannel.id,
        staffRole: staffRole.id,
        categoryParent: categoryParent.id,
        logChannel: logChannel.id
    });
    if (panelChannel.type !== discord_js_1.ChannelType.GuildText) {
        await interaction.reply({
            content: '패널 채널은 텍스트 채널이어야 합니다.',
            ephemeral: true
        });
        return;
    }
    const textChannel = await interaction.guild.channels.fetch(panelChannel.id);
    if (!textChannel) {
        await interaction.reply({
            content: '패널 채널을 찾을 수 없습니다.',
            ephemeral: true
        });
        return;
    }
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle('📩 1:1 문의')
        .setDescription('1:1 문의가 필요하신가요? 아래 드롭다운에서 문의 카테고리를 선택해주세요.')
        .setColor(0x5865F2)
        .setFooter({ text: '문의 카테고리를 선택하면 전용 채널이 생성됩니다.' });
    const selectMenu = new discord_js_1.StringSelectMenuBuilder()
        .setCustomId('create-ticket-menu')
        .setPlaceholder('문의 카테고리를 선택해주세요')
        .addOptions([
        {
            label: '일반 문의',
            description: '일반적인 문의 사항',
            value: 'general',
            emoji: '💬'
        },
        {
            label: '서버 신고 / 제보',
            description: '서버 내 문제점 신고 및 제보',
            value: 'report',
            emoji: '🚨'
        },
        {
            label: '이벤트 / 파트너십',
            description: '이벤트 및 파트너십 관련 문의',
            value: 'event',
            emoji: '🎉'
        }
    ]);
    const row = new discord_js_1.ActionRowBuilder()
        .addComponents(selectMenu);
    await textChannel.send({
        embeds: [embed],
        components: [row]
    });
    await interaction.reply({
        content: `✅ 티켓 시스템이 성공적으로 설정되었습니다!\n패널: <#${panelChannel.id}>\n스태프: <@&${staffRole.id}>\n카테고리: <#${categoryParent.id}>\n로그: <#${logChannel.id}>`,
        ephemeral: true
    });
}
