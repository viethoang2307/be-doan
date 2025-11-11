import { DatasetController } from '@/module/dataset/controllers/dataset.controller'
import express from 'express'
import { container } from 'tsyringe'
const router = express.Router()

const datasetController = container.resolve(DatasetController) // ✅ tsyringe inject DatasetService tự động

/**
 * @swagger
 * /datasets:
 *   post:
 *     summary: Create a new dataset
 *     tags: [Dataset]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *               - price
 *               - url
 *               - thumbnail
 *               - license
 *               - terms
 *             properties:
 *               name:
 *                 type: string
 *                 description: Dataset name
 *                 example: "Sample Dataset"
 *               slug:
 *                 type: string
 *                 description: Unique slug for the dataset
 *                 example: "sample-dataset"
 *               description:
 *                 type: string
 *                 description: Dataset description
 *                 example: "This is a sample dataset"
 *               price:
 *                 type: number
 *                 description: Dataset price
 *                 example: 99.99
 *               url:
 *                 type: string
 *                 description: Dataset URL
 *                 example: "https://example.com/dataset"
 *               thumbnail:
 *                 type: string
 *                 description: Thumbnail image URL
 *                 example: "https://example.com/thumbnail.jpg"
 *               license:
 *                 type: string
 *                 description: License information
 *                 example: "MIT License"
 *               terms:
 *                 type: string
 *                 description: Terms and conditions
 *                 example: "Terms and conditions text"
 *               visibility:
 *                 type: string
 *                 enum: [private, org, public]
 *                 description: Dataset visibility
 *                 default: public
 *                 example: "public"
 *               created_by:
 *                 type: number
 *                 description: User ID who creates the dataset
 *                 example: 1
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
 *         description: Dataset created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   description: Created dataset information
 *                 message:
 *                   type: string
 *                   example: "Tao dataset thanh cong"
 *       400:
 *         description: Bad request
 */
router.post('/datasets', datasetController.createDataset)

/**
 * @swagger
 * /datasets/user:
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
router.get('/datasets/user', datasetController.getDatasetsByUser)

/**
 * @swagger
 * /datasets/{id}:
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
router.get('/datasets/:id', datasetController.getDatasetById)

/**
 * @swagger
 * /datasets/{id}:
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
router.put('/datasets/:id', datasetController.updateDataset)

/**
 * @swagger
 * /datasets/{id}:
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
router.delete('/datasets/:id', datasetController.deleteDataset)

export default router
