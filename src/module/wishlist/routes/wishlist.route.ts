import { authenticateToken } from '@/middleware/auth.middleware'
import { WishlistController } from '@/module/wishlist/controllers/wishlist.controller'
import express from 'express'
import { container } from 'tsyringe'

const router = express.Router()
const wishlistController = container.resolve(WishlistController)

/**
 * @swagger
 * tags:
 *   - name: Wishlist
 *     description: APIs quan ly danh sach yeu thich dataset
 */

/**
 * @swagger
 * /api/wishlist:
 *   get:
 *     summary: Lay danh sach dataset yeu thich cua nguoi dung
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lay danh sach wishlist thanh cong
 *       401:
 *         description: Unauthorized
 */
router.get('/api/wishlist', authenticateToken, wishlistController.getWishlist)

/**
 * @swagger
 * /api/wishlist:
 *   post:
 *     summary: Them dataset vao wishlist
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - datasetId
 *             properties:
 *               datasetId:
 *                 type: integer
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Them dataset vao wishlist thanh cong
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post('/api/wishlist', authenticateToken, wishlistController.addToWishlist)

/**
 * @swagger
 * /api/wishlist/{datasetId}:
 *   delete:
 *     summary: Xoa dataset khoi wishlist
 *     tags: [Wishlist]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: datasetId
 *         schema:
 *           type: integer
 *         required: true
 *         description: ID dataset can xoa
 *     responses:
 *       200:
 *         description: Xoa dataset khoi wishlist thanh cong
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Dataset khong ton tai trong wishlist
 */
router.delete('/api/wishlist/:datasetId', authenticateToken, wishlistController.removeFromWishlist)

export default router

