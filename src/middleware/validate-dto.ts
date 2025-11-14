import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { NextFunction, Request, Response } from 'express'

export const validateDto = (DtoClass: any) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Chuyển body sang instance của class DTO
      const dtoObject = plainToInstance(DtoClass, req.body)

      // Validate instance
      const errors = await validate(dtoObject, { whitelist: true, forbidNonWhitelisted: true })

      if (errors.length > 0) {
        const messages = errors.map((err) => Object.values(err.constraints || {})).flat()
        return res.status(400).json({ message: messages })
      }

      req.body = dtoObject
      next()
    } catch (err) {
      console.error('Validation error:', err)
      res.status(500).json({ message: 'Internal Server Error' })
    }
  }
}
