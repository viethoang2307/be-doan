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
 *     summary: Get all datasets that have not been deleted (paginated)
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
 *                   description: Created dataset with GCS URI for dataset file and Cloudinary URL for thumbnail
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
router.put('/api/datasets/:id', authenticateToken, datasetController.updateDataset)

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

export default router
