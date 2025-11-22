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

/**
 * @swagger
 * /api/v1/challenges:
 *   post:
 *     summary: Create a new challenge
 *     tags: [Challenges]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *               - name
 *               - description
 *             properties:
 *               id:
 *                 type: string
 *                 description: Unique challenge identifier
 *                 example: "my-challenge-2024"
 *               name:
 *                 type: string
 *                 description: Challenge name
 *                 example: "Machine Learning Competition"
 *               description:
 *                 type: string
 *                 description: Challenge description
 *                 example: "A competition to predict house prices"
 *               problemType:
 *                 type: string
 *                 enum: [classification_binary, classification_multiclass, classification_multilabel, regression, ranking, object_detection, segmentation, nlp_text_classification, nlp_translation, nlp_summarization, time_series_forecasting]
 *                 example: "regression"
 *               bannerImage:
 *                 type: string
 *                 example: "/images/default-banner.png"
 *               logo:
 *                 type: string
 *                 example: "/images/default-logo.png"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["machine-learning", "regression"]
 *               startDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-01-01"
 *               endDate:
 *                 type: string
 *                 format: date
 *                 example: "2024-12-31"
 *               maxSubmissions:
 *                 type: integer
 *                 nullable: true
 *                 description: Maximum number of submissions allowed per user per day. Null for unlimited.
 *                 example: 5
 *                 default: false
 *               overviewContent:
 *                 type: object
 *                 description: Challenge overview content
 *                 properties:
 *                   summary:
 *                     type: string
 *                     description: Brief summary of the challenge
 *                     example: "A machine learning competition to predict house prices"
 *                   overviewParagraphs:
 *                     type: string
 *                     description: Detailed overview paragraphs
 *                     example: "This challenge focuses on regression techniques..."
 *                   descriptionParagraphs:
 *                     type: string
 *                     description: Additional description paragraphs
 *                     example: "Participants will work with real-world data..."
 *                   evaluationCriteria:
 *                     type: array
 *                     description: List of evaluation criteria
 *                     items:
 *                       type: object
 *                       properties:
 *                         title:
 *                           type: string
 *                           example: "Accuracy"
 *                         weight:
 *                           type: string
 *                           example: "70%"
 *                         description:
 *                           type: string
 *                           example: "Model accuracy on test set"
 *                   awards:
 *                     type: object
 *                     description: Award points for top 3 positions
 *                     properties:
 *                       first:
 *                         type: number
 *                         description: Points awarded for 1st place
 *                         example: 1000
 *                       second:
 *                         type: number
 *                         description: Points awarded for 2nd place
 *                         example: 500
 *                       third:
 *                         type: number
 *                         description: Points awarded for 3rd place
 *                         example: 300
 *                   startDate:
 *                     type: string
 *                     format: date
 *                     description: Challenge start date
 *                     example: "2024-01-01"
 *               dataResources:
 *                 type: object
 *                 description: Challenge data resources configuration
 *                 properties:
 *                   datasetDescription:
 *                     type: string
 *                     example: "Dataset contains training and test data"
 *                   dataFields:
 *                     type: array
 *                     items:
 *                       type: object
 *                       properties:
 *                         name:
 *                           type: string
 *                         description:
 *                           type: string
 *               rule:
 *                 type: string
 *                 description: Challenge rules in HTML format
 *                 example: "<p>Rules and guidelines for the challenge</p>"
 *     responses:
 *       201:
 *         description: Challenge created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 statusCode:
 *                   type: integer
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       400:
 *         description: Bad request - missing required fields or invalid data
 *       401:
 *         description: Unauthorized - authentication required
 *       409:
 *         description: Conflict - challenge with this ID already exists
 */
router.post('/', authenticateToken, challengeController.createChallenge)

/**
 * @swagger
 * /api/v1/challenges:
 *   get:
 *     summary: Get list of challenges with pagination and filtering
 *     tags: [Challenges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *         description: Number of challenges per page
 *       - in: query
 *         name: filter
 *         schema:
 *           type: string
 *           enum: [all, created, joined]
 *           default: all
 *         description: Filter challenges (all, created by user, or joined by user)
 *     responses:
 *       200:
 *         description: List of challenges retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 statusCode:
 *                   type: integer
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     items:
 *                       type: array
 *                       description: List of challenges
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           description:
 *                             type: string
 *                           status:
 *                             type: string
 *                             enum: [ongoing, upcoming, ended]
 *                           participantsCount:
 *                             type: integer
 *                           hasJoined:
 *                             type: boolean
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                           example: 1
 *                         limit:
 *                           type: integer
 *                           example: 12
 *                         total:
 *                           type: integer
 *                           example: 50
 *                         totalPages:
 *                           type: integer
 *                           example: 5
 */
router.get('/', optionalAuthenticateToken, challengeController.listChallenges)
/**
 * @swagger
 * /api/v1/challenges/{id}/overview:
 *   get:
 *     summary: Get challenge overview content
 *     tags: [Challenge Overview]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Challenge overview retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: string
 *                     overviewParagraphs:
 *                       type: string
 *                     descriptionParagraphs:
 *                       type: string
 *                     evaluationCriteria:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           title:
 *                             type: string
 *                           weight:
 *                             type: string
 *                           description:
 *                             type: string
 *                     awards:
 *                       type: object
 *                       properties:
 *                         first:
 *                           type: number
 *                         second:
 *                           type: number
 *                         third:
 *                           type: number
 *                     startDate:
 *                       type: string
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/overview', overviewController.getOverview)

/**
 * @swagger
 * /api/v1/challenges/{id}/data:
 *   get:
 *     summary: Get challenge data resources
 *     tags: [Challenge Data]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Challenge data resources retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     challengeId:
 *                       type: string
 *                     datasetDescription:
 *                       type: string
 *                       nullable: true
 *                     dataFields:
 *                       type: array
 *                       items:
 *                         type: object
 *                     dataExplorerFiles:
 *                       type: array
 *                       items:
 *                         type: object
 *                     summary:
 *                       type: array
 *                       items:
 *                         type: object
 *                     metadata:
 *                       type: array
 *                       items:
 *                         type: object
 *                     banner:
 *                       type: object
 *                       nullable: true
 *                     actions:
 *                       type: object
 *                       nullable: true
 *                     trainingFiles:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           fileName:
 *                             type: string
 *                           filePath:
 *                             type: string
 *                           description:
 *                             type: string
 *                             nullable: true
 *                     testFiles:
 *                       type: object
 *                       nullable: true
 *                       properties:
 *                         fileName:
 *                           type: string
 *                         filePath:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                     exampleSubmissionFiles:
 *                       type: object
 *                       nullable: true
 *                       properties:
 *                         fileName:
 *                           type: string
 *                         filePath:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                   description: |
 *                     Note: expectedOutputFiles and scoringRowIndices are excluded from the response
 *                     as they are used internally for scoring purposes only.
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/data', dataController.getData)
/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}:
 *   get:
 *     summary: Get a specific discussion topic
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *     responses:
 *       200:
 *         description: Discussion topic retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     title:
 *                       type: string
 *                     body:
 *                       type: string
 *                     author:
 *                       type: object
 *                     commentCount:
 *                       type: integer
 *                     votes:
 *                       type: integer
 *                     owned:
 *                       type: boolean
 *                     comments:
 *                       type: array
 *                       items:
 *                         type: object
 *       404:
 *         description: Discussion topic not found
 */
router.get('/:id/discussion/:discussionId', optionalAuthenticateToken, discussionController.getDiscussionTopic)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion:
 *   get:
 *     summary: Get list of discussion topics for a challenge
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: List of discussion topics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     pinned:
 *                       type: array
 *                       items:
 *                         type: object
 *                     topics:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           author:
 *                             type: object
 *                           commentCount:
 *                             type: integer
 *                           votes:
 *                             type: integer
 *                           owned:
 *                             type: boolean
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/discussion', optionalAuthenticateToken, discussionController.getDiscussionTopics)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion:
 *   post:
 *     summary: Create a new discussion topic
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Question about the dataset"
 *               content:
 *                 type: string
 *                 example: "Can someone explain the data format?"
 *     responses:
 *       201:
 *         description: Discussion topic created successfully
 *       400:
 *         description: Bad request - missing required fields
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/discussion', authenticateToken, discussionController.createDiscussionTopic)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}:
 *   delete:
 *     summary: Delete a discussion topic
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *     responses:
 *       200:
 *         description: Discussion topic deleted successfully
 *       403:
 *         description: Forbidden - only topic owner can delete
 *       404:
 *         description: Discussion topic not found
 */
router.delete('/:id/discussion/:discussionId', authenticateToken, discussionController.deleteDiscussionTopic)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}/upvote:
 *   post:
 *     summary: Upvote a discussion topic
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *     responses:
 *       200:
 *         description: Topic upvoted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Discussion topic not found
 */
router.post('/:id/discussion/:discussionId/upvote', authenticateToken, discussionController.upvoteDiscussionTopic)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}/comment:
 *   post:
 *     summary: Add a comment to a discussion topic
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 example: "This is a helpful comment"
 *               parentCommentId:
 *                 type: string
 *                 nullable: true
 *                 description: ID of parent comment if this is a reply
 *     responses:
 *       201:
 *         description: Comment added successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/discussion/:discussionId/comment', authenticateToken, discussionController.addCommentToTopic)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}/comment/{commentId}:
 *   delete:
 *     summary: Delete a comment
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       403:
 *         description: Forbidden - only comment owner can delete
 *       404:
 *         description: Comment not found
 */
router.delete('/:id/discussion/:discussionId/comment/:commentId', authenticateToken, discussionController.deleteComment)

/**
 * @swagger
 * /api/v1/challenges/{id}/discussion/{discussionId}/comment/{commentId}/upvote:
 *   post:
 *     summary: Upvote a comment
 *     tags: [Challenge Discussion]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: discussionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Discussion topic ID
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Comment ID
 *     responses:
 *       200:
 *         description: Comment upvoted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Comment not found
 */
router.post('/:id/discussion/:discussionId/comment/:commentId/upvote', authenticateToken, discussionController.upvoteComment)
/**
 * @swagger
 * /api/v1/challenges/{id}/leaderboard:
 *   get:
 *     summary: Get challenge leaderboard
 *     tags: [Challenge Leaderboard]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Leaderboard retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     leaderboard:
 *                       type: array
 *                       description: List of leaderboard entries sorted by rank
 *                       items:
 *                         type: object
 *                         properties:
 *                           rank:
 *                             type: integer
 *                             description: Leaderboard rank (1-based)
 *                             example: 1
 *                           displayName:
 *                             type: string
 *                             description: Participant display name
 *                             example: "John Doe"
 *                           avatarUrl:
 *                             type: string
 *                             nullable: true
 *                             description: Participant avatar URL
 *                           score:
 *                             type: string
 *                             nullable: true
 *                             description: Submission score
 *                             example: "0.12345"
 *                           entries:
 *                             type: integer
 *                             nullable: true
 *                             description: Number of submissions
 *                             example: 5
 *                           lastSubmission:
 *                             type: string
 *                             nullable: true
 *                             description: Last submission timestamp
 *                           joined:
 *                             type: string
 *                             nullable: true
 *                             description: Join date
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/leaderboard', leaderboardController.getLeaderboard)

/**
 * @swagger
 * /api/v1/challenges/{id}/rules:
 *   get:
 *     summary: Get challenge rules
 *     tags: [Challenge Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Challenge rules retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     description:
 *                       type: string
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/rules', rulesController.getRules)

/**
 * @swagger
 * /api/v1/challenges/{id}/submissions:
 *   get:
 *     summary: Get list of submissions for a challenge
 *     tags: [Challenge Submissions]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: List of submissions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     submissions:
 *                       type: array
 *                       description: List of user's submissions for this challenge
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           submissionId:
 *                             type: string
 *                           title:
 *                             type: string
 *                           status:
 *                             type: string
 *                             enum: [pending, processing, success, failed]
 *                           score:
 *                             type: string
 *                             nullable: true
 *                           description:
 *                             type: string
 *                             nullable: true
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/submissions', optionalAuthenticateToken, submissionController.listSubmissions)

/**
 * @swagger
 * /api/v1/challenges/{id}/submissions:
 *   post:
 *     summary: Create a new submission for a challenge
 *     tags: [Challenge Submissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - files
 *             properties:
 *               title:
 *                 type: string
 *                 example: "My submission"
 *               description:
 *                 type: string
 *                 example: "Description of my approach"
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: CSV files (max 10 files)
 *     responses:
 *       201:
 *         description: Submission created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                     submissionId:
 *                       type: string
 *                     title:
 *                       type: string
 *                     status:
 *                       type: string
 *                     challengeId:
 *                       type: string
 *       400:
 *         description: Bad request - missing files or title, or daily max submissions limit reached
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 */
router.post('/:id/submissions', authenticateToken, challengeFileUploadLocal.array('files', 10), submissionController.createSubmission)

// File upload routes
/**
 * @swagger
 * /api/v1/challenges/{challengeId}/files/upload:
 *   post:
 *     summary: Upload a file for a challenge
 *     tags: [Challenge Files]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: File to upload
 *     responses:
 *       200:
 *         description: File uploaded successfully
 *       400:
 *         description: Bad request
 *       404:
 *         description: Challenge not found
 */
router.post('/:challengeId/files/upload', challengeFileUploadLocal.single('file'), ChallengeFileController.uploadFile)

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/files:
 *   get:
 *     summary: Get list of files for a challenge
 *     tags: [Challenge Files]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: List of files retrieved successfully
 *       404:
 *         description: Challenge not found
 */
router.get('/:challengeId/files', ChallengeFileController.getFiles)

/**
 * @swagger
 * /api/v1/challenges/files/download/{challengeId}/{filename}:
 *   get:
 *     summary: Download a specific file
 *     tags: [Challenge Files]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: File name
 *     responses:
 *       200:
 *         description: File downloaded successfully
 *       404:
 *         description: File not found
 */
router.get('/files/download/:challengeId/:filename', ChallengeFileController.downloadFile)

/**
 * @swagger
 * /api/v1/challenges/{challengeId}/files/download-all:
 *   get:
 *     summary: Download all files for a challenge as a zip
 *     tags: [Challenge Files]
 *     parameters:
 *       - in: path
 *         name: challengeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Zip file downloaded successfully
 *       404:
 *         description: Challenge not found
 */
router.get('/:challengeId/files/download-all', ChallengeFileController.downloadAllFiles)

/**
 * @swagger
 * /api/v1/challenges/files/{fileId}:
 *   delete:
 *     summary: Delete a file
 *     tags: [Challenge Files]
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: integer
 *         description: File ID
 *     responses:
 *       200:
 *         description: File deleted successfully
 *       404:
 *         description: File not found
 */
router.delete('/files/:fileId', ChallengeFileController.deleteFile)

// Participant routes (protected)
/**
 * @swagger
 * /api/v1/challenges/{id}/join:
 *   post:
 *     summary: Join a challenge
 *     tags: [Challenge Participants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Successfully joined the challenge
 *       400:
 *         description: Bad request - challenge has ended or not started
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 */
router.post('/:id/join', authenticateToken, participantController.joinChallenge)

/**
 * @swagger
 * /api/v1/challenges/{id}/leave:
 *   post:
 *     summary: Leave a challenge
 *     tags: [Challenge Participants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Successfully left the challenge
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 */
router.post('/:id/leave', authenticateToken, participantController.leaveChallenge)

/**
 * @swagger
 * /api/v1/challenges/{id}/participation:
 *   get:
 *     summary: Get user's participation status for a challenge
 *     tags: [Challenge Participants]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Participation status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     hasJoined:
 *                       type: boolean
 *                       description: Whether the authenticated user has joined this challenge
 *                       example: true
 *                     status:
 *                       type: string
 *                       nullable: true
 *                       enum: [active, withdrawn]
 *                       description: Participation status if user has joined
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/participation', authenticateToken, participantController.getParticipationStatus)

/**
 * @swagger
 * /api/v1/challenges/{id}/participants:
 *   get:
 *     summary: Get list of participants for a challenge
 *     tags: [Challenge Participants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: List of participants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     participants:
 *                       type: array
 *                       description: List of challenge participants
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           userId:
 *                             type: integer
 *                           challengeId:
 *                             type: string
 *                           status:
 *                             type: string
 *                             enum: [active, withdrawn]
 *                           joinedAt:
 *                             type: string
 *                             format: date-time
 *       404:
 *         description: Challenge not found
 */
router.get('/:id/participants', participantController.getChallengeParticipants)

/**
 * @swagger
 * /api/v1/challenges/{id}:
 *   get:
 *     summary: Get challenge by ID
 *     tags: [Challenges]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Challenge retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 statusCode:
 *                   type: integer
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: "my-challenge-2024"
 *                     name:
 *                       type: string
 *                       example: "Machine Learning Competition"
 *                     description:
 *                       type: string
 *                       example: "A competition to predict house prices"
 *                     problemType:
 *                       type: string
 *                       nullable: true
 *                       example: "regression"
 *                     bannerImage:
 *                       type: string
 *                       nullable: true
 *                     logo:
 *                       type: string
 *                       nullable: true
 *                     tags:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["machine-learning", "regression"]
 *                     participantsCount:
 *                       type: integer
 *                       example: 42
 *                     maxSubmissions:
 *                       type: integer
 *                       nullable: true
 *                       example: 5
 *                     startDate:
 *                       type: string
 *                       nullable: true
 *                       format: date
 *                       example: "2024-01-01"
 *                     endDate:
 *                       type: string
 *                       nullable: true
 *                       format: date
 *                       example: "2024-12-31"
 *                     status:
 *                       type: string
 *                       enum: [ongoing, upcoming, ended]
 *                       example: "ongoing"
 *                     hasJoined:
 *                       type: boolean
 *                       example: false
 *                     createdBy:
 *                       type: integer
 *                       nullable: true
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                     leaderboard:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           rank:
 *                             type: integer
 *                           displayName:
 *                             type: string
 *                           avatarUrl:
 *                             type: string
 *                             nullable: true
 *                     overviewContent:
 *                       type: object
 *                       nullable: true
 *                     dataResources:
 *                       type: object
 *                       nullable: true
 *                     rule:
 *                       type: string
 *                       nullable: true
 *       404:
 *         description: Challenge not found
 */
router.get('/:id', challengeController.getChallengeById)

/**
 * @swagger
 * /api/v1/challenges/{id}:
 *   put:
 *     summary: Update a challenge
 *     tags: [Challenges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               problemType:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *               maxSubmissions:
 *                 type: integer
 *                 nullable: true
 *                 description: Maximum number of submissions allowed per user per day. Null for unlimited.
 *                 example: 5
 *               overviewContent:
 *                 type: object
 *                 description: Challenge overview content (same structure as create endpoint)
 *               dataResources:
 *                 type: object
 *                 description: Challenge data resources configuration
 *               rule:
 *                 type: string
 *                 description: Challenge rules in HTML format
 *     responses:
 *       200:
 *         description: Challenge updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 message:
 *                   type: string
 *                   example: "Challenge updated successfully"
 *                 data:
 *                   type: object
 *                   description: Updated challenge object (same structure as GET /challenges/{id})
 *       400:
 *         description: Bad request - invalid data or challenge is currently ongoing
 *       401:
 *         description: Unauthorized - authentication required
 *       403:
 *         description: Forbidden - only challenge creator can update
 *       404:
 *         description: Challenge not found
 */
router.put('/:id', authenticateToken, challengeController.updateChallenge)

/**
 * @swagger
 * /api/v1/challenges/{id}:
 *   delete:
 *     summary: Delete a challenge
 *     tags: [Challenges]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID
 *     responses:
 *       200:
 *         description: Challenge deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - only challenge creator can delete
 *       404:
 *         description: Challenge not found
 */
router.delete('/:id', authenticateToken, challengeController.deleteChallenge)

export default router
