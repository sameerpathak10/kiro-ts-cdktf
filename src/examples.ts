/**
 * Usage examples for the configuration classes
 * This file demonstrates how to use the TypeScript interfaces and classes
 */

import {
  BucketConfiguration,
  PolicyConfiguration,
  StackConfiguration,
  createDevelopmentConfig,
  createProductionConfig,
} from './config';

/**
 * Example 1: Basic bucket configuration with defaults
 */
export function createBasicConfig(): StackConfiguration {
  return new StackConfiguration();
}

/**
 * Example 2: Custom bucket configuration
 */
export function createCustomConfig(): StackConfiguration {
  const bucketConfig = new BucketConfiguration({
    bucketName: 'my-company-data-bucket',
    environment: 'staging',
    enableVersioning: true,
    enableEncryption: true,
    encryptionAlgorithm: 'AES256',
    additionalTags: {
      Team: 'DevOps',
      CostCenter: '12345',
    },
  });

  const policyConfig = new PolicyConfiguration({
    allowedActions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
    restrictedPrefix: 'secure-data/',
    principal: 'arn:aws:iam::123456789012:root',
  });

  return new StackConfiguration({
    bucketConfig,
    policyConfig,
    region: 'us-west-2',
    stackName: 'custom-s3-stack',
  });
}

/**
 * Example 3: Development environment configuration
 */
export function createDevConfig(): StackConfiguration {
  return createDevelopmentConfig({
    region: 'us-east-1',
    bucketConfig: new BucketConfiguration({
      bucketName: 'dev-test-bucket-12345',
      additionalTags: {
        Developer: 'john.doe',
        Purpose: 'testing',
      },
    }),
  });
}

/**
 * Example 4: Production environment configuration
 */
export function createProdConfig(): StackConfiguration {
  return createProductionConfig({
    region: 'us-west-2',
    accountId: '123456789012',
    bucketConfig: new BucketConfiguration({
      bucketName: 'prod-critical-data-bucket',
      encryptionAlgorithm: 'aws:kms',
      kmsKeyId: 'arn:aws:kms:us-west-2:123456789012:key/12345678-1234-1234-1234-123456789012',
      additionalTags: {
        Environment: 'production',
        CriticalData: 'true',
        BackupSchedule: 'daily',
        ComplianceRequired: 'true',
      },
    }),
    policyConfig: new PolicyConfiguration({
      allowedActions: ['s3:GetObject', 's3:PutObject'],
      restrictedPrefix: 'production-data/',
      principal: 'arn:aws:iam::123456789012:role/ProductionDataAccessRole',
    }),
  });
}

/**
 * Example 5: Multi-environment configuration factory
 */
export function createConfigForEnvironment(envName: string): StackConfiguration {
  switch (envName.toLowerCase()) {
    case 'development':
    case 'dev':
      return createDevConfig();

    case 'staging':
    case 'stage':
      return createCustomConfig();

    case 'production':
    case 'prod':
      return createProdConfig();

    default:
      throw new Error(`Unknown environment: ${envName}`);
  }
}

/**
 * Example 6: Configuration validation example
 */
export function validateConfiguration(config: StackConfiguration): void {
  const validation = config.validate();

  if (!validation.isValid) {
    console.error('Configuration validation failed:');
    validation.errors.forEach(error => console.error(`  - ${error}`));
    throw new Error('Invalid configuration');
  }

  if (validation.warnings.length > 0) {
    console.warn('Configuration warnings:');
    validation.warnings.forEach(warning => console.warn(`  - ${warning}`));
  }

  console.log('Configuration is valid!');
}

/**
 * Example usage demonstration
 */
if (require.main === module) {
  console.log('=== Configuration Examples ===\n');

  try {
    // Example 1: Basic configuration
    console.log('1. Basic Configuration:');
    const basicConfig = createBasicConfig();
    console.log(`   Bucket: ${basicConfig.bucketConfig.bucketName}`);
    console.log(`   Region: ${basicConfig.region}\n`);

    // Example 2: Custom configuration
    console.log('2. Custom Configuration:');
    const customConfig = createCustomConfig();
    console.log(`   Bucket: ${customConfig.bucketConfig.bucketName}`);
    console.log(`   Environment: ${customConfig.bucketConfig.environment}`);
    console.log(`   Region: ${customConfig.region}\n`);

    // Example 3: Development configuration
    console.log('3. Development Configuration:');
    const devConfig = createDevConfig();
    console.log(`   Bucket: ${devConfig.bucketConfig.bucketName}`);
    console.log(`   Force Destroy: ${devConfig.bucketConfig.forceDestroy}\n`);

    // Example 4: Validation
    console.log('4. Configuration Validation:');
    validateConfiguration(basicConfig);
  } catch (error) {
    console.error('Error:', error instanceof Error ? error.message : error);
  }
}
