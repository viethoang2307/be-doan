import { ChallengeController } from '@/module/challenges/controllers/ChallengeController'
import { ChallengeCodeController } from '@/module/challenges/controllers/ChallengeCodeController'
import { ChallengeDataController } from '@/module/challenges/controllers/ChallengeDataController'
import { ChallengeModelController } from '@/module/challenges/controllers/ChallengeModelController'
import { ChallengeNotebookController } from '@/module/challenges/controllers/ChallengeNotebookController'
import { ChallengeOverviewController } from '@/module/challenges/controllers/ChallengeOverviewController'
import { ChallengeDiscussionController } from '@/module/challenges/controllers/ChallengeDiscussionController'
import { ChallengeLeaderboardController } from '@/module/challenges/controllers/ChallengeLeaderboardController'
import { ChallengeRulesController } from '@/module/challenges/controllers/ChallengeRulesController'
import { ChallengeTeamController } from '@/module/challenges/controllers/ChallengeTeamController'
import { ChallengeSubmissionController } from '@/module/challenges/controllers/ChallengeSubmissionController'
import { Router } from 'express'

const router = Router()
const challengeController = new ChallengeController()
const notebookController = new ChallengeNotebookController()
const overviewController = new ChallengeOverviewController()
const dataController = new ChallengeDataController()
const codeController = new ChallengeCodeController()
const modelController = new ChallengeModelController()
const discussionController = new ChallengeDiscussionController()
const leaderboardController = new ChallengeLeaderboardController()
const rulesController = new ChallengeRulesController()
const teamController = new ChallengeTeamController()
const submissionController = new ChallengeSubmissionController()

router.get('/', challengeController.listChallenges)
router.get('/:id/overview', overviewController.getOverview)
router.get('/:id/data', dataController.getData)
router.get('/:id/code', codeController.getCodeMeta)
router.get('/:id/discussion/:discussionId', discussionController.getDiscussionTopic)
router.get('/:id/discussion', discussionController.getDiscussionTopics)
router.get('/:id/leaderboard', leaderboardController.getLeaderboard)
router.get('/:id/rules', rulesController.getRules)
router.get('/:id/models', modelController.getModels)
router.get('/:id/notebooks', notebookController.listNotebooks)
router.get('/:id/notebooks/:notebookId', notebookController.getNotebookById)
router.get('/:id/submissions', submissionController.listSubmissions)
router.get('/:id/team', teamController.getTeam)
router.get('/:id', challengeController.getChallengeById)

export default router
