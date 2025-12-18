import { authenticateToken } from '@/middleware/auth.middleware'
import datasetUpload from '@/middleware/datasetUpload'
import { DatasetController } from '@/module/dataset/controllers/dataset.controller'
import express from 'express'
import { container } from 'tsyringe'
const router = express.Router()

const datasetController = container.resolve(DatasetController)

/**
 * @swagger
 * /api/datasets:
 *   get:
 *     summary: Get all datasets that have not been deleted (paginated) with optional filters
 *     tags: [Dataset]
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
 *           default: 10
 *         description: Number of datasets per page
 *       - in: query
 *         name: format
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter by mimeType from storage_objects (e.g., 'text/csv', 'application/json', 'application/zip', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
 *       - in: query
 *         name: time
 *         schema:
 *           type: string
 *           enum: [all, today, this_week, this_month, this_year]
 *           default: all
 *         description: Filter by creation time
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum price filter
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum price filter
 *       - in: query
 *         name: minRating
 *         schema:
 *           type: number
 *         description: Minimum rating filter (0.0 - 5.0)
 *       - in: query
 *         name: minSize
 *         schema:
 *           type: number
 *         description: Minimum size in MB (from storage_objects)
 *       - in: query
 *         name: maxSize
 *         schema:
 *           type: number
 *         description: Maximum size in MB (from storage_objects)
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [free, paid]
 *         description: Filter by type - free (price = 0) or paid (price > 0)
 *       - in: query
 *         name: tagIds
 *         schema:
 *           type: array
 *           items:
 *             type: integer
 *         description: Filter datasets by tag IDs. Returns datasets that have at least one of the specified tags.
 *         example: [1, 2, 3]
 *     responses:
 *       200:
 *         description: List of datasets retrieved successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/datasets', authenticateToken, datasetController.getAllDatasets)

/**
 * @swagger
 * /api/datasets:
 *   post:
 *     summary: Create a new dataset
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *               - license
 *               - terms
 *               - datasetFile
 *             properties:
 *               datasetFile:
 *                 type: string
 *                 format: binary
 *                 description: Dataset file to be uploaded to Google Cloud Storage (CSV or SQL only, max 150MB)
 *               testDatasetFile:
 *                 type: string
 *                 format: binary
 *                 description: Test dataset file for preview/testing (CSV or SQL only, max 10MB, optional)
 *               thumbnail:
 *                 type: string
 *                 format: binary
 *                 description: Thumbnail image uploaded to Cloudinary (optional, max 10MB)
 *               name:
 *                 type: string
 *                 example: "Sample Dataset"
 *               description:
 *                 type: string
 *                 example: "This is a sample dataset"
 *               price:
 *                 type: number
 *                 example: 99.99
 *               license:
 *                 type: string
 *                 example: "MIT License"
 *               terms:
 *                 type: string
 *                 example: "Terms and conditions text"
 *               visibility:
 *                 type: string
 *                 enum: [private, org, public]
 *                 default: public
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of tag names. Tags will be created if they don't exist, then linked to the dataset.
 *                 example: ["Machine Learning", "Data Science", "Python"]
 *                 x-example: ["Machine Learning", "Data Science", "Python"]
 *     responses:
 *       200:
 *         description: Dataset created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Created dataset with url, thumbnail StorageObject references, and tags
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     name:
 *                       type: string
 *                       example: "Sample Dataset"
 *                     tags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 1
 *                           name:
 *                             type: string
 *                             example: "Machine Learning"
 *                 message:
 *                   type: string
 *                   example: "Tao dataset thanh cong"
 *       400:
 *         description: Bad request - validation error or unsupported file type (only CSV and SQL files are supported for dataset)
 *       401:
 *         description: Unauthorized - token required
 *       500:
 *         description: Internal server error
 */

router.post(
  '/api/datasets',
  authenticateToken,
  datasetUpload.fields([
    { name: 'datasetFile', maxCount: 1 },
    { name: 'testDatasetFile', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  datasetController.createDataset
)

/**
 * @swagger
 * /api/datasets/user:
 *   get:
 *     summary: Get list of datasets by user ID
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *         example: 1
 *     responses:
 *       200:
 *         description: List of datasets retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     description: Dataset information
 *                 message:
 *                   type: string
 *                   example: "Lay danh sach dataset thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 */
router.get('/api/datasets/user', authenticateToken, datasetController.getDatasetsByUser)

/**
 * @swagger
 * /api/datasets/{id}:
 *   get:
 *     summary: Get dataset detail by ID
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dataset ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Dataset detail retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Dataset information with relations
 *                 message:
 *                   type: string
 *                   example: "Lay chi tiet dataset thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Dataset not found
 */
router.get('/api/datasets/:id', authenticateToken, datasetController.getDatasetById)

/**
 * @swagger
 * /api/datasets/{id}:
 *   put:
 *     summary: Update a dataset
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     description: Update dataset metadata. Note - url and thumbnail fields are read-only and managed via file uploads during creation. To update dataset files, delete and recreate the dataset.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dataset ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Dataset name
 *                 example: "Updated Dataset Name"
 *               description:
 *                 type: string
 *                 description: Dataset description
 *                 example: "Updated description"
 *               price:
 *                 type: number
 *                 description: Dataset price
 *                 example: 149.99
 *               license:
 *                 type: string
 *                 description: License information
 *                 example: "MIT License"
 *               terms:
 *                 type: string
 *                 description: Terms and conditions
 *                 example: "Updated terms and conditions"
 *               visibility:
 *                 type: string
 *                 enum: [private, org, public]
 *                 description: Dataset visibility
 *                 example: "public"
 *     responses:
 *       200:
 *         description: Dataset updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Updated dataset information
 *                 message:
 *                   type: string
 *                   example: "Cap nhat dataset thanh cong"
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Dataset not found
 */
router.put(
  '/api/datasets/:id',
  authenticateToken,
  datasetUpload.fields([
    { name: 'datasetFile', maxCount: 1 },
    { name: 'testDatasetFile', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 }
  ]),
  datasetController.updateDataset
)

/**
 * @swagger
 * /api/datasets/{id}:
 *   delete:
 *     summary: Delete a dataset
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     description: Soft delete a dataset. This will also cascade delete all associated StorageObjects (dataset file and thumbnail files).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dataset ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Dataset deleted successfully (cascade deletes StorageObjects)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: null
 *                 message:
 *                   type: string
 *                   example: "Xoa dataset thanh cong"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Dataset not found
 */
router.delete('/api/datasets/:id', authenticateToken, datasetController.deleteDataset)

/**
 * @swagger
 * /api/datasets/{id}/download:
 *   get:
 *     summary: Get download URL for a dataset file
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     description: Generate a signed URL for downloading the dataset file. The URL is valid for 24 hours. User must own the dataset or have purchased it (for paid datasets).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dataset ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Download URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     downloadUrl:
 *                       type: string
 *                       description: Signed URL for downloading the file (valid for 24 hours)
 *                       example: "https://storage.googleapis.com/bucket/file.csv?X-Goog-Signature=..."
 *                 message:
 *                   type: string
 *                   example: "Download URL generated successfully"
 *       400:
 *         description: Bad request - user must purchase dataset or dataset file not found
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Dataset not found
 */
router.get('/api/datasets/:id/download', authenticateToken, datasetController.getDownloadUrl)

/**
 * @swagger
 * /api/datasets/{id}/download/test:
 *   get:
 *     summary: Get download URL for a test dataset file
 *     tags: [Dataset]
 *     security:
 *       - bearerAuth: []
 *     description: Generate a signed URL for downloading the test dataset file. The URL is valid for 24 hours. Test dataset files are free to download without purchase verification.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Dataset ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Test dataset download URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     downloadUrl:
 *                       type: string
 *                       description: Signed URL for downloading the test file (valid for 24 hours)
 *                       example: "https://storage.googleapis.com/bucket/test-file.csv?X-Goog-Signature=..."
 *                 message:
 *                   type: string
 *                   example: "Test dataset download URL generated successfully"
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized - token required
 *       404:
 *         description: Test dataset file not found
 */
router.get('/api/datasets/:id/download/test', authenticateToken, datasetController.getTestDownloadUrl)

export default router
