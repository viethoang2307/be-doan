import type { SessionState } from '../../module/analyzeChatbot/interfaces/chatbot.interface'

export class SessionModel {
  private static sessions = new Map<string, SessionState>()

  static set(datasetId: string, session: SessionState): void {
    this.sessions.set(datasetId, session)
  }

  static get(datasetId: string = 'default'): SessionState {
    const session = this.sessions.get(datasetId)
    if (!session) {
      throw new Error(`Session not found for dataset: ${datasetId}`)
    }
    return session
  }

  static has(datasetId: string): boolean {
    return this.sessions.has(datasetId)
  }

  static delete(datasetId: string): boolean {
    return this.sessions.delete(datasetId)
  }

  static clear(): void {
    this.sessions.clear()
  }

  static size(): number {
    return this.sessions.size
  }

  static getAll(): Map<string, SessionState> {
    return this.sessions
  }
}
