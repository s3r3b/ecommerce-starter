import { defineConfig, loadEnv } from "@medusajs/framework/utils"
import {
  assertProductionDatabaseAndRedisSecurity,
  getBackendHttpConfig,
  getNotificationConfig,
  getRedisConfig,
  getStripeProviderOptions,
} from "./src/lib/config-helpers"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

assertProductionDatabaseAndRedisSecurity(process.env)

const httpConfig = getBackendHttpConfig(process.env)
const stripeOptions = getStripeProviderOptions(process.env)
const redisConfig = getRedisConfig(process.env)
const notificationConfig = getNotificationConfig(process.env)

const paymentProviders = [
  ...(stripeOptions
    ? [
        {
          resolve: "@medusajs/medusa/payment-stripe",
          id: "stripe",
          options: stripeOptions,
        },
      ]
    : []),
]

const redisModules = [
  ...(redisConfig.eventsRedisUrl
    ? [
        {
          resolve: "@medusajs/medusa/event-bus-redis",
          options: {
            redisUrl: redisConfig.eventsRedisUrl,
            jobOptions: {
              removeOnComplete: { age: 3600, count: 1000 },
              removeOnFail: { age: 3600, count: 1000 },
            },
          },
        },
      ]
    : []),
  ...(redisConfig.workflowRedisUrl
    ? [
        {
          resolve: "@medusajs/medusa/workflow-engine-redis",
          options: {
            redis: {
              redisUrl: redisConfig.workflowRedisUrl,
            },
          },
        },
      ]
    : []),
  ...(redisConfig.cacheRedisUrl
    ? [
        {
          resolve: "@medusajs/medusa/caching",
          options: {
            providers: [
              {
                resolve: "@medusajs/medusa/caching-redis",
                id: "caching-redis",
                is_default: true,
                options: {
                  redisUrl: redisConfig.cacheRedisUrl,
                },
              },
            ],
          },
        },
      ]
    : []),
  ...(redisConfig.lockingRedisUrl
    ? [
        {
          resolve: "@medusajs/medusa/locking",
          options: {
            providers: [
              {
                resolve: "@medusajs/medusa/locking-redis",
                id: "locking-redis",
                is_default: true,
                options: {
                  redisUrl: redisConfig.lockingRedisUrl,
                },
              },
            ],
          },
        },
      ]
    : []),
]

const notificationModule = {
  resolve: "@medusajs/medusa/notification",
  options: {
    providers: [
      notificationConfig.mode === "sendgrid"
        ? {
            resolve: "@medusajs/medusa/notification-sendgrid",
            id: "sendgrid",
            options: {
              channels: ["email"],
              api_key: notificationConfig.apiKey,
              from: notificationConfig.from,
            },
          }
        : {
            resolve: "@medusajs/medusa/notification-local",
            id: "local",
            options: {
              channels: ["email"],
            },
          },
    ],
  },
}

export default defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    ...(redisConfig.sessionRedisUrl ? { redisUrl: redisConfig.sessionRedisUrl } : {}),
    http: httpConfig,
  },
  featureFlags: {
    ...(redisConfig.cacheRedisUrl ? { caching: true } : {}),
  },
  admin: {
    disable: process.env.DISABLE_MEDUSA_ADMIN === "true",
    path: "/app",
  },
  modules: [
    ...redisModules,
    notificationModule,
    {
      resolve: "./src/modules/account-verification",
    },
    {
      resolve: "./src/modules/newsletter",
    },
    ...(paymentProviders.length > 0
      ? [
          {
            resolve: "@medusajs/medusa/payment",
            options: {
              providers: paymentProviders,
            },
          },
        ]
      : []),
    {
      resolve: "@medusajs/medusa/fulfillment",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/fulfillment-manual",
            id: "manual",
          },
        ],
      },
    },
  ],
})
