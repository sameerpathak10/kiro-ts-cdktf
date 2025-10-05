/**
 * Examples demonstrating advanced IAM policy configurations
 * Shows how to use the enhanced S3PolicyBuilder and utilities
 */

import { S3PolicyBuilder, S3PolicyUtils } from './iam-policy';

/**
 * Example 1: Basic read-write policy
 */
export function createBasicReadWritePolicy(bucketName: string) {
  const config = S3PolicyUtils.createReadWritePolicy('app-data/');
  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 2: IP-restricted policy for secure environments
 */
export function createSecureIpRestrictedPolicy(bucketName: string) {
  const config = S3PolicyUtils.createIpRestrictedPolicy(
    ['s3:GetObject', 's3:PutObject'],
    'secure-data/',
    ['192.168.1.0/24', '10.0.0.0/8'] // Corporate network ranges
  );

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 3: Time-restricted policy for temporary access
 */
export function createTemporaryAccessPolicy(bucketName: string) {
  const config = S3PolicyUtils.createTimeRestrictedPolicy(
    ['s3:GetObject'],
    'temp-data/',
    '2024-01-01T00:00:00Z', // Start time
    '2024-12-31T23:59:59Z' // End time
  );

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 4: Advanced policy with multiple restrictions
 */
export function createAdvancedRestrictedPolicy(bucketName: string) {
  const config = {
    allowedActions: ['s3:GetObject', 's3:PutObject'],
    restrictedPrefix: 'restricted/',
    principal: 'arn:aws:iam::123456789012:role/DataAccessRole',
    allowObjectOperations: true,
    allowBucketOperations: false,
    ipRestrictions: {
      allowedIps: ['203.0.113.0/24'], // Specific public IP range
      deniedIps: ['198.51.100.0/24'], // Blocked IP range
    },
    timeRestrictions: {
      startTime: '2024-06-01T09:00:00Z', // Business hours start
      endTime: '2024-06-01T17:00:00Z', // Business hours end
    },
    conditions: {
      'aws:RequestedRegion': 'us-east-1', // Restrict to specific region
      'aws:SecureTransport': 'true', // Require HTTPS
    },
    additionalResourcePatterns: [
      'shared/*', // Allow access to shared folder
      'public/*', // Allow access to public folder
    ],
  };

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 5: Read-only policy for analytics team
 */
export function createAnalyticsReadOnlyPolicy(bucketName: string) {
  const config = {
    allowedActions: ['s3:GetObject', 's3:ListBucket'],
    restrictedPrefix: 'analytics-data/',
    principal: 'arn:aws:iam::123456789012:role/AnalyticsTeamRole',
    allowObjectOperations: true,
    allowBucketOperations: true, // Allow listing for analytics
    conditions: {
      'aws:PrincipalTag/Department': 'Analytics',
      'aws:PrincipalTag/AccessLevel': ['ReadOnly', 'Analyst'],
    },
  };

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 6: Development environment policy with full access
 */
export function createDevelopmentPolicy(bucketName: string) {
  const config = {
    allowedActions: [
      's3:GetObject',
      's3:PutObject',
      's3:DeleteObject',
      's3:ListBucket',
      's3:GetObjectVersion',
    ],
    restrictedPrefix: 'dev-data/',
    principal: 'arn:aws:iam::123456789012:role/DeveloperRole',
    allowObjectOperations: true,
    allowBucketOperations: true,
    conditions: {
      'aws:PrincipalTag/Environment': 'Development',
    },
    additionalResourcePatterns: ['test-data/*', 'temp/*'],
  };

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 7: Cross-account access policy
 */
export function createCrossAccountPolicy(bucketName: string, trustedAccountId: string) {
  const config = {
    allowedActions: ['s3:GetObject'],
    restrictedPrefix: 'shared/',
    principal: `arn:aws:iam::${trustedAccountId}:root`,
    allowObjectOperations: true,
    allowBucketOperations: false,
    conditions: {
      'aws:SourceAccount': trustedAccountId,
      'aws:SecureTransport': 'true',
    },
  };

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Example 8: Compliance policy with audit logging
 */
export function createCompliancePolicy(bucketName: string) {
  const config = {
    allowedActions: ['s3:GetObject', 's3:PutObject'],
    restrictedPrefix: 'compliance-data/',
    principal: 'arn:aws:iam::123456789012:role/ComplianceRole',
    allowObjectOperations: true,
    allowBucketOperations: false,
    conditions: {
      'aws:CloudTrailLogged': 'true', // Require CloudTrail logging
      'aws:MultiFactorAuthPresent': 'true', // Require MFA
      'aws:TokenIssueTime': {
        DateGreaterThan: '2024-01-01T00:00:00Z',
      },
    },
  };

  return new S3PolicyBuilder(bucketName, config);
}

/**
 * Utility function to demonstrate policy validation
 */
export function validatePolicyConfiguration(bucketName: string, config: unknown): void {
  try {
    const builder = new S3PolicyBuilder(bucketName, config as any);
    const statements = builder.buildPolicy();

    console.log('✅ Policy configuration is valid');
    console.log(`📋 Generated ${statements.length} policy statement(s)`);

    statements.forEach((stmt, index) => {
      console.log(`   Statement ${index + 1}:`);
      console.log(`     Effect: ${stmt.effect}`);
      console.log(`     Actions: ${stmt.actions.join(', ')}`);
      console.log(`     Resources: ${stmt.resources.join(', ')}`);
      if (stmt.conditions && stmt.conditions.length > 0) {
        console.log(`     Conditions: ${stmt.conditions.length} condition(s)`);
      }
    });
  } catch (error) {
    console.error('❌ Policy configuration is invalid:');
    console.error(`   ${error instanceof Error ? error.message : error}`);
  }
}

/**
 * Example usage demonstration
 */
if (require.main === module) {
  console.log('=== IAM Policy Examples ===\n');

  const bucketName = 'example-bucket';

  // Example 1: Basic policy
  console.log('1. Basic Read-Write Policy:');
  validatePolicyConfiguration(bucketName, S3PolicyUtils.createReadWritePolicy());
  console.log();

  // Example 2: IP restricted policy
  console.log('2. IP Restricted Policy:');
  const ipConfig = S3PolicyUtils.createIpRestrictedPolicy(['s3:GetObject'], 'secure/', [
    '192.168.1.0/24',
  ]);
  validatePolicyConfiguration(bucketName, ipConfig);
  console.log();

  // Example 3: Advanced policy
  console.log('3. Advanced Restricted Policy:');
  try {
    createAdvancedRestrictedPolicy(bucketName);
    console.log('✅ Advanced policy created successfully');
  } catch (error) {
    console.error('❌ Failed to create advanced policy:', error);
  }
  console.log();

  // Example 4: Invalid policy
  console.log('4. Invalid Policy (for demonstration):');
  validatePolicyConfiguration(bucketName, {
    allowedActions: [], // Invalid: empty actions
    restrictedPrefix: 'test/',
  });
}
