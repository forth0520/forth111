import { Injectable } from '@nestjs/common';
import { User } from '../auth/auth.service';

export interface UserPresence {
  userId: string;
  userName: string;
  userColor: string;
  cursor?: { x: number; y: number };
  selection?: string[];
}

@Injectable()
export class CollaborationService {
  private userPresence = new Map<string, Map<string, UserPresence>>();

  updateUserPresence(
    roomId: string,
    user: User,
    cursor?: { x: number; y: number },
    selection?: string[],
  ): void {
    let presence = this.userPresence.get(roomId);
    if (!presence) {
      presence = new Map();
      this.userPresence.set(roomId, presence);
    }
    const userPresence: UserPresence = {
      userId: user.id,
      userName: user.name,
      userColor: user.color,
      cursor,
      selection,
    };
    presence.set(user.id, userPresence);
  }

  removeUserPresence(roomId: string, userId: string): void {
    const presence = this.userPresence.get(roomId);
    if (presence) {
      presence.delete(userId);
    }
  }

  getRoomPresence(roomId: string): UserPresence[] {
    const presence = this.userPresence.get(roomId);
    return presence ? Array.from(presence.values()) : [];
  }
}
