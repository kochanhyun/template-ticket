"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ticketSystem = exports.TicketSystemManager = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const DATA_FILE = path_1.default.join(process.cwd(), 'ticket_system.json');
class TicketSystemManager {
    constructor() {
        this.data = {};
        this.loadData();
    }
    loadData() {
        try {
            if (fs_1.default.existsSync(DATA_FILE)) {
                const fileContent = fs_1.default.readFileSync(DATA_FILE, 'utf-8');
                this.data = JSON.parse(fileContent);
            }
        }
        catch (error) {
            console.error('Error loading ticket system data:', error);
            this.data = {};
        }
    }
    saveData() {
        try {
            fs_1.default.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
        }
        catch (error) {
            console.error('Error saving ticket system data:', error);
        }
    }
    ensureGuildData(guildId) {
        if (!this.data[guildId]) {
            this.data[guildId] = {
                activeTickets: []
            };
        }
    }
    setSetup(guildId, setup) {
        this.ensureGuildData(guildId);
        this.data[guildId].setup = setup;
        this.saveData();
    }
    getSetup(guildId) {
        return this.data[guildId]?.setup;
    }
    addTicket(guildId, ticket) {
        this.ensureGuildData(guildId);
        this.data[guildId].activeTickets.push(ticket);
        this.saveData();
    }
    hasActiveTicket(guildId, userId) {
        const guildData = this.data[guildId];
        if (!guildData)
            return false;
        return guildData.activeTickets.some(ticket => ticket.userId === userId && ticket.active);
    }
    getTicketByChannel(guildId, channelId) {
        const guildData = this.data[guildId];
        if (!guildData)
            return undefined;
        return guildData.activeTickets.find(ticket => ticket.channelId === channelId);
    }
    closeTicket(guildId, channelId) {
        const guildData = this.data[guildId];
        if (!guildData)
            return;
        const ticketIndex = guildData.activeTickets.findIndex(ticket => ticket.channelId === channelId);
        if (ticketIndex !== -1) {
            guildData.activeTickets[ticketIndex].active = false;
            this.saveData();
        }
    }
}
exports.TicketSystemManager = TicketSystemManager;
exports.ticketSystem = new TicketSystemManager();
