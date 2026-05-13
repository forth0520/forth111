import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { RoomService, Room } from './room.service';

@Controller('room')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  @Post('create')
  createRoom(
    @Body('userId') userId: string,
    @Body('name') name?: string,
  ): { room: Room } {
    const room = this.roomService.createRoom(userId, name);
    return { room };
  }

  @Post('join')
  joinRoom(
    @Body('roomId') roomId: string,
    @Body('userId') userId: string,
  ): { room?: Room } {
    const room = this.roomService.joinRoom(roomId, userId);
    return { room };
  }

  @Get(':id')
  getRoom(@Param('id') id: string): { room?: Room } {
    const room = this.roomService.getRoom(id);
    return { room };
  }

  @Get(':id/users')
  getRoomUsers(@Param('id') id: string): { userIds: string[] } {
    const userIds = this.roomService.getRoomUsers(id);
    return { userIds };
  }
}
