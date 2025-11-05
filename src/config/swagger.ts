import swaggerJsdoc from 'swagger-jsdoc'
import swaggerUi from 'swagger-ui-express'

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'BE-DOAN API Documentation',
      version: '1.0.0',
      description: 'API documentation for BE-DOAN project'
    },
    tags: [
      {
        name: 'Authentication',
        description: 'Authentication related endpoints'
      }
    ],
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Local server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/module/**/routes/*.ts', './src/module/**/*.route.ts'] // Path to the API routes
}

const swaggerSpec = swaggerJsdoc(options)

export { swaggerSpec, swaggerUi }
