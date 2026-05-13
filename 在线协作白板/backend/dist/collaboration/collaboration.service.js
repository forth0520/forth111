"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollaborationService = void 0;
const common_1 = require("@nestjs/common");
let CollaborationService = class CollaborationService {
    constructor() {
        this.userPresence = new Map();
    }
    updateUserPresence(roomId, user, cursor, selection) {
        let presence = this.userPresence.get(roomId);
        if (!presence) {
            presence = new Map();
            this.userPresence.set(roomId, presence);
        }
        const userPresence = {
            userId: user.id,
            userName: user.name,
            userColor: user.color,
            cursor,
            selection,
        };
        presence.set(user.id, userPresence);
    }
    removeUserPresence(roomId, userId) {
        const presence = this.userPresence.get(roomId);
        if (presence) {
            presence.delete(userId);
        }
    }
    getRoomPresence(roomId) {
        const presence = this.userPresence.get(roomId);
        return presence ? Array.from(presence.values()) : [];
    }
};
exports.CollaborationService = CollaborationService;
exports.CollaborationService = CollaborationService = __decorate([
    (0, common_1.Injectable)()
], CollaborationService);
//# sourceMappingURL=collaboration.service.js.map