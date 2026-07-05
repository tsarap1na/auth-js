import { randomUUID } from "node:crypto";
import type { User } from "../types/index.js";


export class UserStore {
  private readonly usersById = new Map<string, User>();
  private readonly usersByEmail = new Map<string, User>();

  findByEmail(email: string): User | undefined {
    return this.usersByEmail.get(email);
  }

  findById(id: string): User | undefined {
    return this.usersById.get(id);
  }

  emailExists(email: string): boolean {
    return this.usersByEmail.has(email);
  }

  create(email: string, passwordHash: string, roles: User["roles"] = ["user"]): User {
    const user: User = {
      id: randomUUID(),
      email,
      passwordHash,
      roles,
      createdAt: new Date(),
    };

    this.usersById.set(user.id, user);
    this.usersByEmail.set(user.email, user);
    return user;
  }

  listAll(): User[] {
    return Array.from(this.usersById.values());
  }
}

export const userStore = new UserStore();
