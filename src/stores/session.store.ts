import { randomUUID } from "node:crypto";
import type { Session } from "../types/index.js";

export class SessionStore {
  private readonly sessions = new Map<string, Session>();

  create(userId: string, ttlHours: number): Session {
    
    const now = new Date();
    const session: Session = {
      id: randomUUID(),
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + ttlHours * 60 * 60 * 1000),
    };

    this.sessions.set(session.id, session);
    return session;
  }

  findById(sessionId: string): Session | undefined {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return undefined;
    }

    if (session.expiresAt <= new Date()) {
      this.sessions.delete(sessionId);
      return undefined;
    }

    return session;
  }

  delete(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}

export const sessionStore = new SessionStore();
