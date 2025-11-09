import { ChallengeController } from '@/module/challenges/controllers/ChallengeController'
import { ChallengeDataController } from '@/module/challenges/controllers/ChallengeDataController'
import { ChallengeModelController } from '@/module/challenges/controllers/ChallengeModelController'
import { ChallengeOverviewController } from '@/module/challenges/controllers/ChallengeOverviewController'
import { ChallengeDiscussionController } from '@/module/challenges/controllers/ChallengeDiscussionController'
import { ChallengeLeaderboardController } from '@/module/challenges/controllers/ChallengeLeaderboardController'
import { ChallengeRulesController } from '@/module/challenges/controllers/ChallengeRulesController'
import { ChallengeSubmissionController } from '@/module/challenges/controllers/ChallengeSubmissionController'
import { ChallengeFileController } from '@/module/challenges/controllers/ChallengeFileController'
import { ChallengeParticipantController } from '@/module/challenges/controllers/ChallengeParticipantController'
import challengeFileUploadLocal from '@/middleware/challengeFileUploadLocal'
import { Router } from 'express'

const router = Router()
const challengeController = new ChallengeController()
const overviewController = new ChallengeOverviewController()
const dataController = new ChallengeDataController()
const modelController = new ChallengeModelController()
const discussionController = new ChallengeDiscussionController()
const leaderboardController = new ChallengeLeaderboardController()
const rulesController = new ChallengeRulesController()
const submissionController = new ChallengeSubmissionController()
const participantController = new ChallengeParticipantController()

router.post('/', challengeController.createChallenge)
router.get('/', challengeController.listChallenges)
router.get('/:id/overview', overviewController.getOverview)
router.get('/:id/data', dataController.getData)
router.get('/:id/discussion/:discussionId', discussionController.getDiscussionTopic)
router.get('/:id/discussion', discussionController.getDiscussionTopics)
router.post('/:id/discussion', discussionController.createDiscussionTopic)
router.get('/:id/leaderboard', leaderboardController.getLeaderboard)
router.get('/:id/rules', rulesController.getRules)
router.get('/:id/models', modelController.getModels)
router.post('/:id/models', challengeFileUploadLocal.single('file'), modelController.createModel)
router.get('/:id/submissions', submissionController.listSubmissions)
router.post('/:id/submissions', challengeFileUploadLocal.single('file'), submissionController.createSubmission)

// File upload routes
router.post('/:challengeId/files/upload', challengeFileUploadLocal.single('file'), ChallengeFileController.uploadFile)
router.get('/:challengeId/files', ChallengeFileController.getFiles)
router.get('/files/download/:challengeId/:filename', ChallengeFileController.downloadFile)
router.delete('/files/:fileId', ChallengeFileController.deleteFile)

// Participant routes
router.post('/:id/join', participantController.joinChallenge)
router.post('/:id/leave', participantController.leaveChallenge)
router.get('/:id/participation', participantController.getParticipationStatus)
router.get('/:id/participants', participantController.getChallengeParticipants)

router.get('/:id', challengeController.getChallengeById)
router.delete('/:id', challengeController.deleteChallenge)

export default router
