/**
 * Examples demonstrating S3 output management and utilities
 * Shows how to use the enhanced output system with different configurations
 */

import { App } from 'cdktf';
import { S3Stack } from './s3-stack';
import { StackConfiguration, createDevelopmentConfig, createProductionConfig } from './config';
import { S3OutputUtils } from './outputs';

/**
 * Example 1: Basic stack with default outputs
 */
export function createStackWithDefaultOutputs() {
  const app = new App();
  const config = new StackConfiguration();

  const stack = new S3Stack(app, 'default-outputs-stack', config);

  // Access outputs through the stack
  const outputManager = stack.outputs;
  const metadata = outputManager.getOutputMetadata();

  console.log('Default outputs created:');
  metadata.forEach(meta => {
    console.log(`  - ${meta.key}: ${meta.description}`);
  });

  return { app, stack };
}

/**
 * Example 2: Development stack with minimal outputs
 */
export function createDevelopmentStackWithMinimalOutputs() {
  const app = new App();
  const config = createDevelopmentConfig();

  const stack = new S3Stack(app, 'dev-minimal-stack', config);

  // The stack automatically uses default output configuration
  // but we can demonstrate how to work with minimal config
  const minimalConfig = S3OutputUtils.createMinimalConfig();
  console.log('Minimal output configuration:', minimalConfig);

  return { app, stack };
}

/**
 * Example 3: Production stack with comprehensive outputs
 */
export function createProductionStackWithComprehensiveOutputs() {
  const app = new App();
  const config = createProductionConfig();

  const stack = new S3Stack(app, 'prod-comprehensive-stack', config);

  // Access all outputs
  const outputs = stack.outputs.getAllOutputs();
  console.log(`Production stack created with ${outputs.size} outputs`);

  return { app, stack };
}

/**
 * Example 4: Custom output management
 */
export function demonstrateCustomOutputs() {
  const app = new App();
  const config = new StackConfiguration({
    bucketConfig: {
      bucketName: 'custom-output-demo-bucket',
      environment: 'demo',
      enableVersioning: true,
      enableEncryption: true,
    },
    region: 'us-west-2',
  });

  const stack = new S3Stack(app, 'custom-outputs-stack', config);
  const outputManager = stack.outputs;

  // Create additional custom outputs
  outputManager.createCustomOutput('bucket-purpose', 'demonstration', {
    description: 'The purpose of this S3 bucket',
    type: 'string',
    tags: ['purpose', 'metadata'],
  });

  outputManager.createCustomOutput('created-by', 'CDKTF-TypeScript-Example', {
    description: 'Tool used to create this bucket',
    type: 'string',
    tags: ['metadata', 'tool'],
  });

  // Demonstrate output retrieval
  const purposeOutput = outputManager.getOutput('bucket-purpose');
  console.log('Custom output created:', purposeOutput ? 'Yes' : 'No');

  return { app, stack };
}

/**
 * Example 5: Output utility functions demonstration
 */
export function demonstrateOutputUtilities() {
  const bucketName = 'example-utility-bucket';
  const region = 'eu-central-1';

  console.log('=== Output Utility Functions Demo ===');

  // Generate URLs
  const standardUrl = S3OutputUtils.generateBucketUrl(bucketName, region, false);
  const regionalUrl = S3OutputUtils.generateBucketUrl(bucketName, region, true);
  const consoleUrl = S3OutputUtils.generateConsoleUrl(bucketName, region);

  console.log('Generated URLs:');
  console.log(`  Standard URL: ${standardUrl}`);
  console.log(`  Regional URL: ${regionalUrl}`);
  console.log(`  Console URL: ${consoleUrl}`);

  // ARN validation
  const validArn = 'arn:aws:s3:::example-utility-bucket';
  const invalidArn = 'arn:aws:ec2:us-east-1:123456789012:instance/i-1234567890abcdef0';

  console.log('ARN Validation:');
  console.log(`  ${validArn} is valid S3 ARN: ${S3OutputUtils.isValidS3Arn(validArn)}`);
  console.log(`  ${invalidArn} is valid S3 ARN: ${S3OutputUtils.isValidS3Arn(invalidArn)}`);

  // ARN formatting
  try {
    const formatted = S3OutputUtils.formatArn(validArn);
    console.log('ARN Components:');
    console.log(`  Service: ${formatted.service}`);
    console.log(`  Region: ${formatted.region || 'N/A'}`);
    console.log(`  Account: ${formatted.account || 'N/A'}`);
    console.log(`  Resource: ${formatted.resource}`);
  } catch (error) {
    console.error('Error formatting ARN:', error);
  }
}

/**
 * Example 6: Output configuration comparison
 */
export function compareOutputConfigurations() {
  console.log('=== Output Configuration Comparison ===');

  const defaultConfig = S3OutputUtils.createDefaultConfig();
  const minimalConfig = S3OutputUtils.createMinimalConfig();
  const comprehensiveConfig = S3OutputUtils.createComprehensiveConfig();

  console.log('Default Configuration:');
  Object.entries(defaultConfig).forEach(([key, value]) => {
    console.log(`  ${key}: ${value}`);
  });

  console.log('\nMinimal Configuration:');
  Object.entries(minimalConfig).forEach(([key, value]) => {
    console.log(`  ${key}: ${value}`);
  });

  console.log('\nComprehensive Configuration:');
  Object.entries(comprehensiveConfig).forEach(([key, value]) => {
    console.log(`  ${key}: ${value}`);
  });
}

/**
 * Example 7: Output validation demonstration
 */
export function demonstrateOutputValidation() {
  const app = new App();
  const config = new StackConfiguration();
  const stack = new S3Stack(app, 'validation-demo-stack', config);

  const outputManager = stack.outputs;
  const validation = outputManager.validateConfiguration();

  console.log('=== Output Validation Results ===');
  console.log(`Configuration is valid: ${validation.isValid}`);

  if (validation.errors.length > 0) {
    console.log('Errors:');
    validation.errors.forEach(error => console.log(`  - ${error}`));
  }

  if (validation.warnings.length > 0) {
    console.log('Warnings:');
    validation.warnings.forEach(warning => console.log(`  - ${warning}`));
  }

  return validation;
}

/**
 * Main demonstration function
 */
export function runOutputExamples() {
  console.log('=== S3 Output Management Examples ===\n');

  try {
    // Example 1: Default outputs
    console.log('1. Creating stack with default outputs...');
    createStackWithDefaultOutputs();
    console.log('✅ Default outputs example completed\n');

    // Example 2: Minimal outputs
    console.log('2. Creating development stack with minimal outputs...');
    createDevelopmentStackWithMinimalOutputs();
    console.log('✅ Minimal outputs example completed\n');

    // Example 3: Comprehensive outputs
    console.log('3. Creating production stack with comprehensive outputs...');
    createProductionStackWithComprehensiveOutputs();
    console.log('✅ Comprehensive outputs example completed\n');

    // Example 4: Custom outputs
    console.log('4. Demonstrating custom outputs...');
    demonstrateCustomOutputs();
    console.log('✅ Custom outputs example completed\n');

    // Example 5: Utility functions
    console.log('5. Demonstrating output utilities...');
    demonstrateOutputUtilities();
    console.log('✅ Output utilities example completed\n');

    // Example 6: Configuration comparison
    console.log('6. Comparing output configurations...');
    compareOutputConfigurations();
    console.log('✅ Configuration comparison completed\n');

    // Example 7: Validation
    console.log('7. Demonstrating output validation...');
    demonstrateOutputValidation();
    console.log('✅ Output validation example completed\n');

    console.log('🎉 All output examples completed successfully!');
  } catch (error) {
    console.error('❌ Error running output examples:', error);
  }
}

/**
 * Example usage demonstration
 */
if (require.main === module) {
  runOutputExamples();
}
