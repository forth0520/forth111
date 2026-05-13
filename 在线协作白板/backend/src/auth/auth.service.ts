import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  name: string;
  color: string;
  avatar?: string;
}

const COLORS = [
  '#1a73e8', '#ea4335', '#34a853', '#fbbc04',
  '#9334e6', '#e91e63', '#00bcd4', '#ff9800'
];

@Injectable()
export class AuthService {
  private users = new Map<string, User>();

  generateGuestUser(): User {
    const id = uuidv4();
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    const user: User = {
      id,
      name: `Guest${Math.floor(Math.random() * 10000)}`,
      color,
    };
    this.users.set(id, user);
    return user;
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  updateUserName(id: string, name: string): User | null {
    const user = this.users.get(id);
    if (user) {
      user.name = name;
      this.users.set(id, user);
      return user;
    }
    return null;
  }
}
