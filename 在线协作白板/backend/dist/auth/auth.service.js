"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const COLORS = [
    '#1a73e8', '#ea4335', '#34a853', '#fbbc04',
    '#9334e6', '#e91e63', '#00bcd4', '#ff9800'
];
let AuthService = class AuthService {
    constructor() {
        this.users = new Map();
    }
    generateGuestUser() {
        const id = (0, uuid_1.v4)();
        const color = COLORS[Math.floor(Math.random() * COLORS.length)];
        const user = {
            id,
            name: `Guest${Math.floor(Math.random() * 10000)}`,
            color,
        };
        this.users.set(id, user);
        return user;
    }
    getUserById(id) {
        return this.users.get(id);
    }
    updateUserName(id, name) {
        const user = this.users.get(id);
        if (user) {
            user.name = name;
            this.users.set(id, user);
            return user;
        }
        return null;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)()
], AuthService);
//# sourceMappingURL=auth.service.js.map