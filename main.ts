/**
 * CDKTF TypeScript Application Entry Point
 * Main application file for S3 Terraform configuration with CDKTF
 */

import { App } from 'cdktf';
import { S3Stack } from './src/s3-stack';
import {
  StackConfiguration,
  createDevelopmentConfig,
  createProductionConfig,
  BucketConfiguration,
  PolicyConfiguration,
} from './src/config';

/**
 * Environment detection and configuration loading
 */
function getEnvironment(): string {
  return process.env.NODE_ENV || process.env.ENVIRONMENT || 'development';
}

/**
 * Gets AWS region from environment variables or defaults
 */
function getAwsRegion(): string {
  return process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
}

/**
 * Gets bucket name from environment variables or uses default
 */
function getBucketName(): string {
  return process.env.BUCKET_NAME || 'kiro-ts-cdktf-sameer';
}

/**
 * Creates configuration based on environment
 */
function createConfigurationForEnvironment(environment: string): StackConfiguration {
  const region = getAwsRegion();
  const bucketName = getBucketName();

  console.log(`🌍 Environment: ${environment}`);
  console.log(`📍 Region: ${region}`);
  console.log(`🪣 Bucket Name: ${bucketName}`);

  switch (environment.toLowerCase()) {
    case 'development':
    case 'dev':
      return createDevelopmentConfig({
        region,
        bucketConfig: new BucketConfiguration({
          bucketName,
          environment: 'development',
          forceDestroy: true, // Allow easy cleanup in development
        }),
      });

    case 'staging':
    case 'stage':
      return new StackConfiguration({
        bucketConfig: new BucketConfiguration({
          bucketName: `${bucketName}-staging`,
          environment: 'staging',
          forceDestroy: false,
          additionalTags: {
            Environment: 'staging',
            Purpose: 'testing',
          },
        }),
        policyConfig: new PolicyConfiguration({
          allowedActions: ['s3:GetObject', 's3:PutObject'],
          restrictedPrefix: 'staging-data/',
        }),
        region,
        stackName: 's3-stack-staging',
      });

    case 'production':
    case 'prod':
      return createProductionConfig({
        region,
        bucketConfig: new BucketConfiguration({
          bucketName: `${bucketName}-prod`,
          environment: 'production',
          forceDestroy: false,
          additionalTags: {
            Environment: 'production',
            CriticalData: 'true',
            BackupRequired: 'true',
            ComplianceRequired: 'true',
          },
        }),
        policyConfig: new PolicyConfiguration({
          allowedActions: ['s3:GetObject', 's3:PutObject'],
          restrictedPrefix: 'production-data/',
        }),
      });

    default:
      console.warn(`⚠️  Unknown environment '${environment}', using development configuration`);
      return createDevelopmentConfig({ region });
  }
}

/**
 * Creates a custom configuration from environment variables
 */
function createCustomConfiguration(): StackConfiguration {
  const region = getAwsRegion();
  const bucketName = getBucketName();
  const environment = getEnvironment();

  // Parse additional configuration from environment variables
  const enableVersioning = process.env.ENABLE_VERSIONING !== 'false';
  const enableEncryption = process.env.ENABLE_ENCRYPTION !== 'false';
  const forceDestroy = process.env.FORCE_DESTROY === 'true';
  const restrictedPrefix = process.env.RESTRICTED_PREFIX || 'app-data/';
  const allowedActions = process.env.ALLOWED_ACTIONS?.split(',') || ['s3:GetObject', 's3:PutObject'];

  console.log('🔧 Custom Configuration:');
  console.log(`   Versioning: ${enableVersioning}`);
  console.log(`   Encryption: ${enableEncryption}`);
  console.log(`   Force Destroy: ${forceDestroy}`);
  console.log(`   Restricted Prefix: ${restrictedPrefix}`);
  console.log(`   Allowed Actions: ${allowedActions.join(', ')}`);

  return new StackConfiguration({
    bucketConfig: new BucketConfiguration({
      bucketName,
      environment,
      enableVersioning,
      enableEncryption,
      forceDestroy,
      additionalTags: {
        CreatedBy: 'CDKTF-TypeScript',
        ConfiguredVia: 'Environment-Variables',
      },
    }),
    policyConfig: new PolicyConfiguration({
      allowedActions,
      restrictedPrefix,
    }),
    region,
    stackName: `s3-stack-${environment}`,
  });
}

/**
 * Validates the configuration and logs any issues
 */
function validateAndLogConfiguration(config: StackConfiguration): void {
  const validation = config.validate();

  if (!validation.isValid) {
    console.error('❌ Configuration validation failed:');
    validation.errors.forEach(error => console.error(`   - ${error}`));
    process.exit(1);
  }

  if (validation.warnings.length > 0) {
    console.warn('⚠️  Configuration warnings:');
    validation.warnings.forEach(warning => console.warn(`   - ${warning}`));
  }

  console.log('✅ Configuration validation passed');
}

/**
 * Main application function
 */
function main(): void {
  console.log('🚀 Starting CDKTF S3 Terraform Configuration');
  console.log('=' .repeat(50));

  try {
    // Initialize CDKTF App
    const app = new App();

    // Determine configuration method
    const useCustomConfig = process.env.USE_CUSTOM_CONFIG === 'true';
    const environment = getEnvironment();

    // Create configuration
    const config = useCustomConfig 
      ? createCustomConfiguration()
      : createConfigurationForEnvironment(environment);

    // Validate configuration
    validateAndLogConfiguration(config);

    // Create S3 Stack
    console.log('🏗️  Creating S3 Stack...');
    const stackName = config.stackName || `s3-stack-${environment}`;
    const stack = new S3Stack(app, stackName, config);

    console.log(`✅ S3 Stack '${stackName}' created successfully`);

    // Log stack information
    console.log('\n📋 Stack Information:');
    console.log(`   Stack Name: ${stackName}`);
    console.log(`   Bucket Name: ${config.bucketConfig.bucketName}`);
    console.log(`   Region: ${config.region}`);
    console.log(`   Environment: ${config.bucketConfig.environment}`);
    console.log(`   Versioning: ${config.bucketConfig.enableVersioning}`);
    console.log(`   Encryption: ${config.bucketConfig.enableEncryption}`);

    // Log output information
    const outputMetadata = stack.outputs.getOutputMetadata();
    console.log(`\n📤 Outputs (${outputMetadata.length} total):`);
    outputMetadata.forEach(meta => {
      console.log(`   - ${meta.key}: ${meta.description}`);
    });

    // Synthesize the app
    console.log('\n🔄 Synthesizing Terraform configuration...');
    app.synth();
    console.log('✅ Terraform configuration synthesized successfully');

    console.log('\n🎉 CDKTF S3 Configuration completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Review the generated Terraform configuration in cdktf.out/');
    console.log('   2. Run `terraform init` in the stack directory');
    console.log('   3. Run `terraform plan` to preview changes');
    console.log('   4. Run `terraform apply` to deploy the infrastructure');

  } catch (error) {
    console.error('❌ Error during CDKTF execution:');
    console.error(error instanceof Error ? error.message : String(error));
    
    if (error instanceof Error && error.stack) {
      console.error('\n🔍 Stack trace:');
      console.error(error.stack);
    }
    
    process.exit(1);
  }
}

/**
 * Display help information
 */
function displayHelp(): void {
  console.log('CDKTF S3 Terraform Configuration');
  console.log('================================');
  console.log('');
  console.log('Environment Variables:');
  console.log('  NODE_ENV / ENVIRONMENT    - Environment (development, staging, production)');
  console.log('  AWS_REGION               - AWS region (default: us-east-1)');
  console.log('  BUCKET_NAME              - S3 bucket name (default: kiro-ts-cdktf-sameer)');
  console.log('  USE_CUSTOM_CONFIG        - Use custom configuration from env vars (true/false)');
  console.log('  ENABLE_VERSIONING        - Enable S3 versioning (default: true)');
  console.log('  ENABLE_ENCRYPTION        - Enable S3 encryption (default: true)');
  console.log('  FORCE_DESTROY            - Allow bucket deletion with objects (default: false)');
  console.log('  RESTRICTED_PREFIX        - IAM policy prefix restriction (default: app-data/)');
  console.log('  ALLOWED_ACTIONS          - Comma-separated S3 actions (default: s3:GetObject,s3:PutObject)');
  console.log('');
  console.log('Usage Examples:');
  console.log('  npm run synth                           # Development environment');
  console.log('  NODE_ENV=production npm run synth       # Production environment');
  console.log('  BUCKET_NAME=my-bucket npm run synth     # Custom bucket name');
  console.log('  USE_CUSTOM_CONFIG=true npm run synth    # Custom configuration');
  console.log('');
  console.log('Commands:');
  console.log('  npm run synth    # Synthesize Terraform configuration');
  console.log('  npm run deploy   # Build and deploy infrastructure');
  console.log('  npm run destroy  # Destroy infrastructure');
}

// Handle command line arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  displayHelp();
  process.exit(0);
}

// Run the main application
if (require.main === module) {
  main();
}
