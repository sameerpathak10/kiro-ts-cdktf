/**
 * Tests for S3 output management system
 */

import { Testing, TerraformStack } from 'cdktf';
import { AwsProvider } from '@cdktf/provider-aws/lib/provider';
import { S3Bucket } from '@cdktf/provider-aws/lib/s3-bucket';
import { S3OutputManager, S3OutputUtils } from '../outputs';

describe('S3OutputManager', () => {
  let app: ReturnType<typeof Testing.app>;
  let stack: TerraformStack;
  let provider: AwsProvider;
  let bucket: S3Bucket;

  beforeEach(() => {
    app = Testing.app();
    stack = new TerraformStack(app, 'test-stack');
    provider = new AwsProvider(stack, 'aws', { region: 'us-east-1' });
    bucket = new S3Bucket(stack, 'test-bucket', {
      bucket: 'test-bucket-name',
      provider,
    });
  });

  test('should create output manager with default configuration', () => {
    const outputManager = new S3OutputManager(stack, bucket);
    expect(outputManager).toBeDefined();
  });

  test('should create all configured outputs', () => {
    const config = S3OutputUtils.createDefaultConfig();
    const outputManager = new S3OutputManager(stack, bucket, config);

    outputManager.createOutputs();

    const outputs = outputManager.getAllOutputs();
    expect(outputs.size).toBeGreaterThan(0);
    expect(outputs.has('bucket-arn')).toBe(true);
    expect(outputs.has('bucket-name')).toBe(true);
    expect(outputs.has('bucket-domain-name')).toBe(true);
    expect(outputs.has('bucket-region')).toBe(true);
  });

  test('should create minimal outputs configuration', () => {
    const config = S3OutputUtils.createMinimalConfig();
    const outputManager = new S3OutputManager(stack, bucket, config);

    outputManager.createOutputs();

    const outputs = outputManager.getAllOutputs();
    expect(outputs.has('bucket-arn')).toBe(true);
    expect(outputs.has('bucket-name')).toBe(true);
    // Additional outputs should still be created
    expect(outputs.has('bucket-hosted-zone-id')).toBe(true);
  });

  test('should create custom outputs', () => {
    const outputManager = new S3OutputManager(stack, bucket);

    const customOutput = outputManager.createCustomOutput('custom-key', 'custom-value', {
      description: 'A custom output for testing',
      type: 'string',
      tags: ['test', 'custom'],
    });

    expect(customOutput).toBeDefined();
    expect(outputManager.getOutput('custom-key')).toBe(customOutput);
  });

  test('should validate configuration correctly', () => {
    const outputManager = new S3OutputManager(stack, bucket);

    const validation = outputManager.validateConfiguration();
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toHaveLength(0);
  });

  test('should provide output metadata', () => {
    const outputManager = new S3OutputManager(stack, bucket);

    const metadata = outputManager.getOutputMetadata();
    expect(metadata).toBeDefined();
    expect(metadata.length).toBeGreaterThan(0);

    const bucketArnMetadata = metadata.find(m => m.key === 'bucket-arn');
    expect(bucketArnMetadata).toBeDefined();
    expect(bucketArnMetadata?.type).toBe('string');
    expect(bucketArnMetadata?.tags).toContain('s3');
  });

  test('should handle empty configuration gracefully', () => {
    const emptyConfig = {
      outputBucketArn: false,
      outputBucketName: false,
      outputBucketDomainName: false,
      outputBucketRegion: false,
    };

    const outputManager = new S3OutputManager(stack, bucket, emptyConfig);
    const validation = outputManager.validateConfiguration();

    expect(validation.isValid).toBe(true);
    expect(validation.warnings.length).toBeGreaterThan(0);
  });
});

describe('S3OutputUtils', () => {
  test('should create default configuration', () => {
    const config = S3OutputUtils.createDefaultConfig();

    expect(config.outputBucketArn).toBe(true);
    expect(config.outputBucketName).toBe(true);
    expect(config.outputBucketDomainName).toBe(true);
    expect(config.outputBucketRegion).toBe(true);
  });

  test('should create minimal configuration', () => {
    const config = S3OutputUtils.createMinimalConfig();

    expect(config.outputBucketArn).toBe(true);
    expect(config.outputBucketName).toBe(true);
    expect(config.outputBucketDomainName).toBe(false);
    expect(config.outputBucketRegion).toBe(false);
  });

  test('should create comprehensive configuration', () => {
    const config = S3OutputUtils.createComprehensiveConfig();

    expect(config.outputBucketArn).toBe(true);
    expect(config.outputBucketName).toBe(true);
    expect(config.outputBucketDomainName).toBe(true);
    expect(config.outputBucketRegion).toBe(true);
  });

  test('should format ARN correctly', () => {
    const arn = 'arn:aws:s3:::my-bucket';
    const formatted = S3OutputUtils.formatArn(arn);

    expect(formatted.service).toBe('s3');
    expect(formatted.region).toBe('');
    expect(formatted.account).toBe('');
    expect(formatted.resource).toBe('my-bucket');
  });

  test('should throw error for invalid ARN', () => {
    const invalidArn = 'invalid-arn';

    expect(() => S3OutputUtils.formatArn(invalidArn)).toThrow('Invalid ARN format');
  });

  test('should generate bucket URL correctly', () => {
    const bucketName = 'my-test-bucket';
    const region = 'us-west-2';

    const standardUrl = S3OutputUtils.generateBucketUrl(bucketName, region, false);
    expect(standardUrl).toBe('https://my-test-bucket.s3.amazonaws.com');

    const regionalUrl = S3OutputUtils.generateBucketUrl(bucketName, region, true);
    expect(regionalUrl).toBe('https://my-test-bucket.s3.us-west-2.amazonaws.com');
  });

  test('should generate console URL correctly', () => {
    const bucketName = 'my-test-bucket';
    const region = 'eu-west-1';

    const consoleUrl = S3OutputUtils.generateConsoleUrl(bucketName, region);
    expect(consoleUrl).toBe(
      'https://s3.console.aws.amazon.com/s3/buckets/my-test-bucket?region=eu-west-1'
    );
  });

  test('should validate S3 ARN correctly', () => {
    const validArn = 'arn:aws:s3:::my-bucket';
    const invalidArn = 'arn:aws:ec2:us-east-1:123456789012:instance/i-1234567890abcdef0';
    const malformedArn = 'not-an-arn';

    expect(S3OutputUtils.isValidS3Arn(validArn)).toBe(true);
    expect(S3OutputUtils.isValidS3Arn(invalidArn)).toBe(false);
    expect(S3OutputUtils.isValidS3Arn(malformedArn)).toBe(false);
  });
});
