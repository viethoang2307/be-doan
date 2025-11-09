import { getChallengeRulesRepository } from '@/repository/challengeRepo/challenge.repository'
import { QueryFailedError } from 'typeorm'

export interface ChallengeRulesDto {
  description: string | null
}

const FALLBACK_RULES: Record<string, ChallengeRulesDto> = {
  'private-ml-sprint': {
    description:
      '<p>Keep the playing field fair and transparent for every participant.</p>' +
      '<h3>Participation guidelines</h3>' +
      '<ul>' +
      '<li>Each team may register up to three verified members.</li>' +
      '<li>You can submit five times per day; only the highest score counts.</li>' +
      '<li>Never share private test data or use unauthorized datasets.</li>' +
      '<li>Winning notebooks must be published within 48 hours after results are announced.</li>' +
      '</ul>' +
      '<h3>Ethics & conduct</h3>' +
      '<ul>' +
      '<li>Respect intellectual property and cite your sources clearly.</li>' +
      '<li>Do not attack the platform or manipulate the leaderboard.</li>' +
      '<li>The host may request a full reproduction of your results at any time.</li>' +
      '<li>Violations can lead to disqualification and suspension from future challenges.</li>' +
      '</ul>' +
      '<h3>Reporting</h3>' +
      '<p>Please report suspicious activity to the organizing team via <a href="mailto:compliance@ai-lab.vn">compliance@ai-lab.vn</a>.</p>'
  }
}

export class ChallengeRulesService {
  public async getRules(challengeId: string): Promise<ChallengeRulesDto | null> {
    const repository = getChallengeRulesRepository()
    try {
      const rules = await repository.findOne({ where: { challengeId } })
      if (rules) {
        return { description: rules.description ?? null }
      }
      return FALLBACK_RULES[challengeId] ?? null
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '42P01') {
        return FALLBACK_RULES[challengeId] ?? null
      }
      throw error
    }
  }
}

