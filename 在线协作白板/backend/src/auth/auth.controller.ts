import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { AuthService, User } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('guest')
  createGuestUser(): { user: User } {
    const user = this.authService.generateGuestUser();
    return { user };
  }

  @Get('user/:id')
  getUser(@Param('id') id: string): { user?: User } {
    const user = this.authService.getUserById(id);
    return { user };
  }

  @Post('user/:id/name')
  updateUserName(
    @Param('id') id: string,
    @Body('name') name: string,
  ): { user?: User } {
    const user = this.authService.updateUserName(id, name);
    return { user };
  }
}
