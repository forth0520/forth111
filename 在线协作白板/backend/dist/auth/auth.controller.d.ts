import { AuthService, User } from './auth.service';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    createGuestUser(): {
        user: User;
    };
    getUser(id: string): {
        user?: User;
    };
    updateUserName(id: string, name: string): {
        user?: User;
    };
}
