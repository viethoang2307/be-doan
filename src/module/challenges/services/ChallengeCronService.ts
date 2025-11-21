import * as cron from 'node-cron'
import { ChallengeFinalizationService } from './ChallengeFinalizationService'

export class ChallengeCronService {
  private finalizationService: ChallengeFinalizationService
  private dailyJob: cron.ScheduledTask | null = null

  constructor() {
    this.finalizationService = new ChallengeFinalizationService()
  }

  /**
   * Start the cronjob to check for ended challenges daily
   * Runs at 12:01 AM every day
   */
  public start(): void {
    // Run daily at 12:01 AM
    this.dailyJob = cron.schedule('1 0 * * *', async () => {
      console.log('Running daily challenge finalization check...')
      try {
        await this.finalizationService.processEndedChallenges()
        console.log('Daily challenge finalization check completed')
      } catch (error) {
        console.error('Error in daily challenge finalization check:', error)
      }
    })

    console.log('Challenge finalization cronjob started (runs daily at 12:01 AM)')
  }

  /**
   * Stop the cronjob
   */
  public stop(): void {
    if (this.dailyJob) {
      this.dailyJob.stop()
      this.dailyJob = null
      console.log('Challenge finalization cronjob stopped')
    }
  }

  /**
   * Process ended challenges immediately (for initialization)
   */
  public async processEndedChallengesNow(): Promise<void> {
    console.log('Processing ended challenges on startup...')
    try {
      await this.finalizationService.processEndedChallenges()
      console.log('Startup challenge finalization check completed')
    } catch (error) {
      console.error('Error in startup challenge finalization check:', error)
    }
  }
}

