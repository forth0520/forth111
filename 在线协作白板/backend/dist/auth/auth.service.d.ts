export interface User {
    id: string;
    name: string;
    color: string;
    avatar?: string;
}
export declare class AuthService {
    private users;
    generateGuestUser(): User;
    getUserById(id: string): User | undefined;
    updateUserName(id: string, name: string): User | null;
}
