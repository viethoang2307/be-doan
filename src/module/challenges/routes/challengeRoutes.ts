import { ChallengeController } from '@/module/challenges/controllers/ChallengeController'
import { ChallengeDataController } from '@/module/challenges/controllers/ChallengeDataController'
import { ChallengeOverviewController } from '@/module/challenges/controllers/ChallengeOverviewController'
import { ChallengeDiscussionController } from '@/module/challenges/controllers/ChallengeDiscussionController'
import { ChallengeLeaderboardController } from '@/module/challenges/controllers/ChallengeLeaderboardController'
import { ChallengeRulesController } from '@/module/challenges/controllers/ChallengeRulesController'
import { ChallengeSubmissionController } from '@/module/challenges/controllers/ChallengeSubmissionController'
import { ChallengeFileController } from '@/module/challenges/controllers/ChallengeFileController'
import { ChallengeParticipantController } from '@/module/challenges/controllers/ChallengeParticipantController'
import challengeFileUploadLocal from '@/middleware/challengeFileUploadLocal'
import { authenticateToken, optionalAuthenticateToken } from '@/middleware/auth.middleware'
import { Router } from 'express'

const router = Router()
const challengeController = new ChallengeController()
const overviewController = new ChallengeOverviewController()
const dataController = new ChallengeDataController()
const discussionController = new ChallengeDiscussionController()
const leaderboardController = new ChallengeLeaderboardController()
const rulesController = new ChallengeRulesController()
const submissionController = new ChallengeSubmissionController()
const participantController = new ChallengeParticipantController()

router.post('/', authenticateToken, challengeController.createChallenge)
router.get('/', optionalAuthenticateToken, challengeController.listChallenges)
router.get('/:id/overview', overviewController.getOverview)
router.get('/:id/data', dataController.getData)
router.get('/:id/discussion/:discussionId', optionalAuthenticateToken, discussionController.getDiscussionTopic)
router.get('/:id/discussion', optionalAuthenticateToken, discussionController.getDiscussionTopics)
router.post('/:id/discussion', authenticateToken, discussionController.createDiscussionTopic)
router.delete('/:id/discussion/:discussionId', authenticateToken, discussionController.deleteDiscussionTopic)
router.post('/:id/discussion/:discussionId/upvote', authenticateToken, discussionController.upvoteDiscussionTopic)
router.post('/:id/discussion/:discussionId/comment', authenticateToken, discussionController.addCommentToTopic)
router.delete('/:id/discussion/:discussionId/comment/:commentId', authenticateToken, discussionController.deleteComment)
router.post('/:id/discussion/:discussionId/comment/:commentId/upvote', authenticateToken, discussionController.upvoteComment)
router.get('/:id/leaderboard', leaderboardController.getLeaderboard)
router.get('/:id/rules', rulesController.getRules)
router.get('/:id/submissions', submissionController.listSubmissions)
router.post('/:id/submissions', authenticateToken, challengeFileUploadLocal.array('files', 10), submissionController.createSubmission)

// File upload routes
router.post('/:challengeId/files/upload', challengeFileUploadLocal.single('file'), ChallengeFileController.uploadFile)
router.get('/:challengeId/files', ChallengeFileController.getFiles)
router.get('/files/download/:challengeId/:filename', ChallengeFileController.downloadFile)
router.get('/:challengeId/files/download-all', ChallengeFileController.downloadAllFiles)
router.delete('/files/:fileId', ChallengeFileController.deleteFile)

// Participant routes (protected)
router.post('/:id/join', authenticateToken, participantController.joinChallenge)
router.post('/:id/leave', authenticateToken, participantController.leaveChallenge)
router.get('/:id/participation', authenticateToken, participantController.getParticipationStatus)
router.get('/:id/participants', participantController.getChallengeParticipants)

router.get('/:id', challengeController.getChallengeById)
router.delete('/:id', challengeController.deleteChallenge)

export default router
