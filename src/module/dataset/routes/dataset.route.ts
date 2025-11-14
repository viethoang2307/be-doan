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
 */
router.get('/api/datasets', datasetController.getAllDatasets)

/**
 * @swagger
 * /api/datasets:
 *   post:
 *     summary: Create a new dataset
 *     tags: [Dataset]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *               - price
 *               - license
 *               - terms
 *             properties:
 *               datasetFile:
 *                 type: string
 *                 format: binary
 *                 description: Dataset file to be uploaded to Cloudinary (sets the `url` field)
 *               thumbnail:
 *                 type: string
 *                 format: binary
 *                 description: Thumbnail image uploaded to Cloudinary
 *               name:
 *                 type: string
 *                 example: "Sample Dataset"
 *               slug:
 *                 type: string
 *                 example: "sample-dataset"
 *               description:
 *                 type: string
 *                 example: "This is a sample dataset"
 *               price:
 *                 type: number
 *                 example: 99.99
 *               url:
 *                 type: string
 *                 description: Fallback URL if no dataset file is uploaded
 *                 example: "https://example.com/dataset"
 *               format:
 *                 type: string
 *                 description: Dataset file format (e.g., csv, parquet)
 *                 example: "csv"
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
 *               created_by:
 *                 type: integer
 *                 example: 1
 *               org_id:
 *                 type: integer
 *                 example: 1
 *               data_source_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       200:
 *         description: Dataset created successfully
 *       400:
 *         description: Bad request
 */

router.post(
  '/api/datasets',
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
 */
router.get('/api/datasets/user', datasetController.getDatasetsByUser)

/**
 * @swagger
 * /api/datasets/{id}:
 *   get:
 *     summary: Get dataset detail by ID
 *     tags: [Dataset]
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
 *       404:
 *         description: Dataset not found
 */
router.get('/api/datasets/:id', datasetController.getDatasetById)

/**
 * @swagger
 * /api/datasets/{id}:
 *   put:
 *     summary: Update a dataset
 *     tags: [Dataset]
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
 *               slug:
 *                 type: string
 *                 description: Unique slug for the dataset
 *                 example: "updated-dataset-slug"
 *               description:
 *                 type: string
 *                 description: Dataset description
 *                 example: "Updated description"
 *               price:
 *                 type: number
 *                 description: Dataset price
 *                 example: 149.99
 *               url:
 *                 type: string
 *                 description: Dataset URL
 *                 example: "https://example.com/updated-dataset"
 *               format:
 *                 type: string
 *                 description: Dataset file format (e.g., csv, parquet)
 *                 example: "parquet"
 *               thumbnail:
 *                 type: string
 *                 description: Thumbnail image URL
 *                 example: "https://example.com/updated-thumbnail.jpg"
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
 *               org_id:
 *                 type: number
 *                 description: Organization ID (optional)
 *                 example: 1
 *               data_source_id:
 *                 type: number
 *                 description: Data source ID (optional)
 *                 example: 1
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
 *         description: Bad request
 *       404:
 *         description: Dataset not found
 */
router.put('/api/datasets/:id', datasetController.updateDataset)

/**
 * @swagger
 * /api/datasets/{id}:
 *   delete:
 *     summary: Delete a dataset
 *     tags: [Dataset]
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
 *         description: Dataset deleted successfully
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
 *       404:
 *         description: Dataset not found
 */
router.delete('/api/datasets/:id', datasetController.deleteDataset)

export default router
