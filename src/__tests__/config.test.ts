/**
 * Tests for configuration classes
 */

import {
  BucketConfiguration,
  PolicyConfiguration,
  StackConfiguration,
  DEFAULT_CONFIG,
  createDevelopmentConfig,
  createProductionConfig,
} from '../config';

describe('BucketConfiguration', () => {
  test('should create with default values', () => {
    const config = new BucketConfiguration();

    expect(config.bucketName).toBe(DEFAULT_CONFIG.BUCKET_NAME);
    expect(config.enableVersioning).toBe(true);
    expect(config.enableEncryption).toBe(true);
    expect(config.encryptionAlgorithm).toBe('AES256');
  });

  test('should accept custom values', () => {
    const config = new BucketConfiguration({
      bucketName: 'my-custom-bucket',
      environment: 'test',
      forceDestroy: true,
    });

    expect(config.bucketName).toBe('my-custom-bucket');
    expect(config.environment).toBe('test');
    expect(config.forceDestroy).toBe(true);
  });

  test('should validate bucket name', () => {
    expect(() => new BucketConfiguration({ bucketName: 'AB' })).toThrow();
    expect(() => new BucketConfiguration({ bucketName: 'valid-bucket-name' })).not.toThrow();
  });

  test('should generate correct tags', () => {
    const config = new BucketConfiguration({
      environment: 'test',
      additionalTags: { CustomTag: 'value' },
    });

    const tags = config.getTags();
    expect(tags.Environment).toBe('test');
    expect(tags.ManagedBy).toBe('CDKTF');
    expect(tags.CustomTag).toBe('value');
  });
});

describe('PolicyConfiguration', () => {
  test('should create with default values', () => {
    const config = new PolicyConfiguration();

    expect(config.allowedActions).toEqual(['s3:GetObject', 's3:PutObject']);
    expect(config.restrictedPrefix).toBe('app-data/');
    expect(config.principal).toBe('*');
  });

  test('should generate correct resource ARN', () => {
    const config = new PolicyConfiguration();
    const arn = config.getResourceArn('my-bucket');

    expect(arn).toBe('arn:aws:s3:::my-bucket/app-data/*');
  });

  test('should validate allowed actions', () => {
    expect(() => new PolicyConfiguration({ allowedActions: [] })).toThrow();
    expect(() => new PolicyConfiguration({ allowedActions: ['s3:GetObject'] })).not.toThrow();
  });
});

describe('StackConfiguration', () => {
  test('should create with default configurations', () => {
    const config = new StackConfiguration();

    expect(config.region).toBe(DEFAULT_CONFIG.REGION);
    expect(config.stackName).toBe(DEFAULT_CONFIG.STACK_NAME);
    expect(config.bucketConfig).toBeDefined();
    expect(config.policyConfig).toBeDefined();
  });

  test('should create development configuration', () => {
    const config = createDevelopmentConfig();

    expect(config.bucketConfig.environment).toBe('development');
    expect(config.bucketConfig.forceDestroy).toBe(true);
  });

  test('should create production configuration', () => {
    const config = createProductionConfig();

    expect(config.bucketConfig.environment).toBe('production');
    expect(config.bucketConfig.forceDestroy).toBe(false);
  });
});
