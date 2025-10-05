/**
 * Tests for S3Stack class
 */

import { Testing } from 'cdktf';
import { S3Stack } from '../s3-stack';
import { StackConfiguration, createDevelopmentConfig } from '../config';

describe('S3Stack', () => {
  test('should create stack with default configuration', () => {
    const app = Testing.app();
    const config = new StackConfiguration();

    const stack = new S3Stack(app, 'test-stack', config);

    expect(stack).toBeDefined();
    expect(stack.stackConfig.bucketConfig.bucketName).toBe('kiro-ts-cdktf-sameer');
    // Note: bucketName and bucketArn return tokens during testing, not actual values
    expect(stack.bucketName).toBeDefined();
    expect(stack.bucketArn).toBeDefined();
  });

  test('should create stack with development configuration', () => {
    const app = Testing.app();
    const config = createDevelopmentConfig();

    const stack = new S3Stack(app, 'dev-stack', config);

    expect(stack).toBeDefined();
    expect(stack.stackConfig.bucketConfig.forceDestroy).toBe(true);
    expect(stack.stackConfig.bucketConfig.environment).toBe('development');
  });

  test('should synthesize to valid Terraform configuration', () => {
    const app = Testing.app();
    const config = new StackConfiguration();

    const stack = new S3Stack(app, 'synth-test-stack', config);

    const synthesized = Testing.synth(stack);
    expect(synthesized).toBeDefined();

    // Check that the synthesized configuration contains expected resources
    const stackConfig = JSON.parse(synthesized);
    expect(stackConfig.resource).toBeDefined();
    expect(stackConfig.resource.aws_s3_bucket).toBeDefined();
  });

  test('should throw error for invalid configuration', () => {
    const app = Testing.app();

    expect(() => {
      new S3Stack(app, 'invalid-stack', {
        bucketConfig: {
          bucketName: 'AB', // Too short
          enableVersioning: true,
          enableEncryption: true,
        },
        policyConfig: {
          allowedActions: ['s3:GetObject'],
          restrictedPrefix: 'app-data/',
        },
        region: 'us-east-1',
      } as StackConfiguration);
    }).toThrow();
  });

  test('should have correct public getters', () => {
    const app = Testing.app();
    const config = new StackConfiguration();

    const stack = new S3Stack(app, 'getter-test-stack', config);

    expect(stack.bucket).toBeDefined();
    expect(stack.bucketArn).toBeDefined();
    expect(stack.bucketName).toBeDefined();
    expect(stack.stackConfig).toBe(config);
  });
});
