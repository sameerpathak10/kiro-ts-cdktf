/**
 * Tests for IAM Policy utilities
 */

import { Testing } from 'cdktf';
import { AwsProvider } from '@cdktf/provider-aws/lib/provider';
import { S3PolicyBuilder, S3PolicyUtils } from '../iam-policy';

describe('S3PolicyBuilder', () => {
  test('should create policy builder with valid configuration', () => {
    const config = {
      allowedActions: ['s3:GetObject', 's3:PutObject'],
      restrictedPrefix: 'app-data/',
    };

    const builder = new S3PolicyBuilder('test-bucket', config);
    expect(builder).toBeDefined();
  });

  test('should throw error for invalid configuration', () => {
    const config = {
      allowedActions: [], // Empty actions array
      restrictedPrefix: 'app-data/',
    };

    expect(() => new S3PolicyBuilder('test-bucket', config)).toThrow();
  });

  test('should build policy with correct statements', () => {
    const config = {
      allowedActions: ['s3:GetObject', 's3:PutObject'],
      restrictedPrefix: 'app-data/',
      principal: 'arn:aws:iam::123456789012:root',
    };

    const builder = new S3PolicyBuilder('test-bucket', config);
    const statements = builder.buildPolicy();

    expect(statements).toHaveLength(1);
    expect(statements[0].effect).toBe('Allow');
    expect(statements[0].actions).toEqual(['s3:GetObject', 's3:PutObject']);
    expect(statements[0].resources).toContain('arn:aws:s3:::test-bucket/app-data/*');
  });

  test('should create policy document with CDKTF', () => {
    const app = Testing.app();
    const provider = new AwsProvider(app, 'aws', { region: 'us-east-1' });

    const config = {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix: 'data/',
    };

    const builder = new S3PolicyBuilder('my-bucket', config);
    const policyDoc = builder.createPolicyDocument(app, 'policy-doc', provider);

    expect(policyDoc).toBeDefined();
  });

  test('should handle IP restrictions', () => {
    const config = {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix: 'secure/',
      ipRestrictions: {
        allowedIps: ['192.168.1.0/24', '10.0.0.1'],
      },
    };

    const builder = new S3PolicyBuilder('secure-bucket', config);
    const statements = builder.buildPolicy();

    expect(statements[0].conditions).toBeDefined();
    expect(statements[0].conditions).toContainEqual({
      test: 'IpAddress',
      variable: 'aws:SourceIp',
      values: ['192.168.1.0/24', '10.0.0.1'],
    });
  });

  test('should handle time restrictions', () => {
    const config = {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix: 'temp/',
      timeRestrictions: {
        startTime: '2024-01-01T00:00:00Z',
        endTime: '2024-12-31T23:59:59Z',
      },
    };

    const builder = new S3PolicyBuilder('temp-bucket', config);
    const statements = builder.buildPolicy();

    expect(statements[0].conditions).toBeDefined();
    expect(statements[0].conditions).toContainEqual({
      test: 'DateGreaterThan',
      variable: 'aws:CurrentTime',
      values: ['2024-01-01T00:00:00Z'],
    });
    expect(statements[0].conditions).toContainEqual({
      test: 'DateLessThan',
      variable: 'aws:CurrentTime',
      values: ['2024-12-31T23:59:59Z'],
    });
  });

  test('should validate IP patterns', () => {
    const validConfig = {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix: 'data/',
      ipRestrictions: {
        allowedIps: ['192.168.1.1', '10.0.0.0/8'],
      },
    };

    expect(() => new S3PolicyBuilder('test-bucket', validConfig)).not.toThrow();

    const invalidConfig = {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix: 'data/',
      ipRestrictions: {
        allowedIps: ['invalid-ip'],
      },
    };

    expect(() => new S3PolicyBuilder('test-bucket', invalidConfig)).toThrow();
  });
});

describe('S3PolicyUtils', () => {
  test('should create read-only policy', () => {
    const policy = S3PolicyUtils.createReadOnlyPolicy('readonly/');

    expect(policy.allowedActions).toEqual(['s3:GetObject']);
    expect(policy.restrictedPrefix).toBe('readonly/');
    expect(policy.allowObjectOperations).toBe(true);
    expect(policy.allowBucketOperations).toBe(false);
  });

  test('should create read-write policy', () => {
    const policy = S3PolicyUtils.createReadWritePolicy('readwrite/');

    expect(policy.allowedActions).toEqual(['s3:GetObject', 's3:PutObject']);
    expect(policy.restrictedPrefix).toBe('readwrite/');
    expect(policy.allowObjectOperations).toBe(true);
    expect(policy.allowBucketOperations).toBe(false);
  });

  test('should create full access policy', () => {
    const policy = S3PolicyUtils.createFullAccessPolicy('full/');

    expect(policy.allowedActions).toEqual(['s3:GetObject', 's3:PutObject', 's3:DeleteObject']);
    expect(policy.restrictedPrefix).toBe('full/');
    expect(policy.allowObjectOperations).toBe(true);
    expect(policy.allowBucketOperations).toBe(false);
  });

  test('should create IP restricted policy', () => {
    const policy = S3PolicyUtils.createIpRestrictedPolicy(['s3:GetObject'], 'secure/', [
      '192.168.1.0/24',
    ]);

    expect(policy.allowedActions).toEqual(['s3:GetObject']);
    expect(policy.restrictedPrefix).toBe('secure/');
    expect(policy.ipRestrictions?.allowedIps).toEqual(['192.168.1.0/24']);
  });

  test('should create time restricted policy', () => {
    const startTime = '2024-01-01T00:00:00Z';
    const endTime = '2024-12-31T23:59:59Z';

    const policy = S3PolicyUtils.createTimeRestrictedPolicy(
      ['s3:GetObject'],
      'temp/',
      startTime,
      endTime
    );

    expect(policy.allowedActions).toEqual(['s3:GetObject']);
    expect(policy.restrictedPrefix).toBe('temp/');
    expect(policy.timeRestrictions?.startTime).toBe(startTime);
    expect(policy.timeRestrictions?.endTime).toBe(endTime);
  });

  test('should validate S3 actions', () => {
    expect(S3PolicyUtils.isValidS3Action('s3:GetObject')).toBe(true);
    expect(S3PolicyUtils.isValidS3Action('s3:PutObject')).toBe(true);
    expect(S3PolicyUtils.isValidS3Action('s3:CustomAction')).toBe(true);
    expect(S3PolicyUtils.isValidS3Action('ec2:DescribeInstances')).toBe(false);
  });

  test('should generate correct resource ARNs', () => {
    expect(S3PolicyUtils.getResourceArn('my-bucket', 'data/')).toBe(
      'arn:aws:s3:::my-bucket/data/*'
    );
    expect(S3PolicyUtils.getResourceArn('my-bucket')).toBe('arn:aws:s3:::my-bucket/*');
    expect(S3PolicyUtils.getBucketArn('my-bucket')).toBe('arn:aws:s3:::my-bucket');
  });
});
