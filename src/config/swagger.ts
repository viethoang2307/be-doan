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
      },
      {
        name: 'Order',
        description: 'Order management endpoints - Create and manage orders for purchasing datasets'
      },
      {
        name: 'Review',
        description: 'Review management endpoints - Users can review datasets they have purchased'
      },
      {
        name: 'Challenges',
        description: 'Challenge management endpoints - Create, read, update, and delete challenges'
      },
      {
        name: 'Challenge Overview',
        description: 'Challenge overview content endpoints - Get challenge overview information'
      },
      {
        name: 'Challenge Data',
        description: 'Challenge data resources endpoints - Get dataset information and files'
      },
      {
        name: 'Challenge Discussion',
        description: 'Challenge discussion and comments endpoints - Manage discussion topics and comments'
      },
      {
        name: 'Challenge Leaderboard',
        description: 'Challenge leaderboard endpoints - View rankings and scores'
      },
      {
        name: 'Challenge Rules',
        description: 'Challenge rules endpoints - Get challenge rules and guidelines'
      },
      {
        name: 'Challenge Submissions',
        description: 'Challenge submission endpoints - Submit and manage challenge submissions'
      },
      {
        name: 'Challenge Files',
        description: 'Challenge file upload/download endpoints - Manage challenge-related files'
      },
      {
        name: 'Challenge Participants',
        description: 'Challenge participant management endpoints - Join, leave, and manage participation'
      }
    ],
    servers: [
      {
        url: 'http://localhost:8080',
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
    }
  },
  apis: ['./src/module/**/routes/*.ts', './src/module/**/*.route.ts'] // Path to the API routes
}

const swaggerSpec = swaggerJsdoc(options)

export { swaggerSpec, swaggerUi }
