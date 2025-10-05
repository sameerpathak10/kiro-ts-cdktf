/**
 * IAM Policy utilities for S3 bucket access control
 * Provides type-safe IAM policy creation and validation
 */

import { DataAwsIamPolicyDocument } from '@cdktf/provider-aws/lib/data-aws-iam-policy-document';
import { S3BucketPolicy } from '@cdktf/provider-aws/lib/s3-bucket-policy';
import { AwsProvider } from '@cdktf/provider-aws/lib/provider';
import { Construct } from 'constructs';

import { PolicyConfig, ValidationResult } from './interfaces';

/**
 * Interface for IAM policy statement configuration
 */
export interface PolicyStatement {
  /** Effect of the policy statement (Allow or Deny) */
  effect: 'Allow' | 'Deny';

  /** List of principals that the statement applies to */
  principals: Array<{
    type: string;
    identifiers: string[];
  }>;

  /** List of actions allowed or denied */
  actions: string[];

  /** List of resources the statement applies to */
  resources: string[];

  /** Optional conditions for the statement */
  conditions?: Array<{
    test: string;
    variable: string;
    values: string[];
  }>;
}

/**
 * Interface for S3-specific policy configuration
 */
export interface S3PolicyConfig extends PolicyConfig {
  /** Whether to allow bucket-level operations */
  allowBucketOperations?: boolean;

  /** Whether to allow object-level operations */
  allowObjectOperations?: boolean;

  /** Additional resource patterns beyond the restricted prefix */
  additionalResourcePatterns?: string[];

  /** IP address restrictions */
  ipRestrictions?: {
    allowedIps?: string[];
    deniedIps?: string[];
  };

  /** Time-based access restrictions */
  timeRestrictions?: {
    startTime?: string;
    endTime?: string;
  };
}

/**
 * IAM Policy builder class for S3 bucket access control
 */
export class S3PolicyBuilder {
  private statements: PolicyStatement[] = [];
  private bucketName: string;
  private config: S3PolicyConfig;

  constructor(bucketName: string, config: S3PolicyConfig) {
    this.bucketName = bucketName;
    this.config = config;

    // Validate configuration
    const validation = this.validateConfig();
    if (!validation.isValid) {
      throw new Error(`Invalid S3 policy configuration: ${validation.errors.join(', ')}`);
    }
  }

  /**
   * Validates the S3 policy configuration
   */
  private validateConfig(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate allowed actions
    if (!this.config.allowedActions || this.config.allowedActions.length === 0) {
      errors.push('At least one allowed action must be specified');
    }

    // Validate actions are S3 actions
    for (const action of this.config.allowedActions) {
      if (!action.startsWith('s3:')) {
        warnings.push(`Action '${action}' does not appear to be an S3 action`);
      }
    }

    // Validate restricted prefix
    if (!this.config.restrictedPrefix) {
      warnings.push('No restricted prefix specified - policy will apply to entire bucket');
    }

    // Validate bucket name
    if (!this.bucketName || this.bucketName.length < 3) {
      errors.push('Invalid bucket name provided');
    }

    // Validate IP restrictions if provided
    if (this.config.ipRestrictions) {
      const { allowedIps, deniedIps } = this.config.ipRestrictions;

      if (allowedIps) {
        for (const ip of allowedIps) {
          if (!this.isValidIpPattern(ip)) {
            errors.push(`Invalid IP pattern: ${ip}`);
          }
        }
      }

      if (deniedIps) {
        for (const ip of deniedIps) {
          if (!this.isValidIpPattern(ip)) {
            errors.push(`Invalid IP pattern: ${ip}`);
          }
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validates IP address patterns
   */
  private isValidIpPattern(ip: string): boolean {
    // Simple IP/CIDR validation
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
    return ipPattern.test(ip);
  }

  /**
   * Builds the main S3 access policy statement
   */
  private buildMainStatement(): PolicyStatement {
    const resources = this.getResourceArns();
    const conditions = this.buildConditions();

    return {
      effect: 'Allow',
      principals: [
        {
          type: '*',
          identifiers: [this.config.principal || '*'],
        },
      ],
      actions: this.config.allowedActions,
      resources,
      conditions: conditions.length > 0 ? conditions : undefined,
    };
  }

  /**
   * Gets all resource ARNs for the policy
   */
  private getResourceArns(): string[] {
    const resources: string[] = [];

    // Add bucket-level resource if bucket operations are allowed
    if (this.config.allowBucketOperations) {
      resources.push(`arn:aws:s3:::${this.bucketName}`);
    }

    // Add object-level resources
    if (this.config.allowObjectOperations !== false) {
      resources.push(`arn:aws:s3:::${this.bucketName}/${this.config.restrictedPrefix}*`);

      // Add additional resource patterns if specified
      if (this.config.additionalResourcePatterns) {
        for (const pattern of this.config.additionalResourcePatterns) {
          resources.push(`arn:aws:s3:::${this.bucketName}/${pattern}`);
        }
      }
    }

    return resources;
  }

  /**
   * Builds policy conditions based on configuration
   */
  private buildConditions(): Array<{ test: string; variable: string; values: string[] }> {
    const conditions: Array<{ test: string; variable: string; values: string[] }> = [];

    // Add IP restrictions
    if (this.config.ipRestrictions) {
      if (this.config.ipRestrictions.allowedIps) {
        conditions.push({
          test: 'IpAddress',
          variable: 'aws:SourceIp',
          values: this.config.ipRestrictions.allowedIps,
        });
      }

      if (this.config.ipRestrictions.deniedIps) {
        conditions.push({
          test: 'NotIpAddress',
          variable: 'aws:SourceIp',
          values: this.config.ipRestrictions.deniedIps,
        });
      }
    }

    // Add time restrictions
    if (this.config.timeRestrictions) {
      if (this.config.timeRestrictions.startTime) {
        conditions.push({
          test: 'DateGreaterThan',
          variable: 'aws:CurrentTime',
          values: [this.config.timeRestrictions.startTime],
        });
      }

      if (this.config.timeRestrictions.endTime) {
        conditions.push({
          test: 'DateLessThan',
          variable: 'aws:CurrentTime',
          values: [this.config.timeRestrictions.endTime],
        });
      }
    }

    // Add custom conditions from base config
    if (this.config.conditions) {
      Object.entries(this.config.conditions).forEach(([variable, values]) => {
        conditions.push({
          test: 'StringEquals',
          variable,
          values: Array.isArray(values) ? values.map(String) : [String(values)],
        });
      });
    }

    return conditions;
  }

  /**
   * Builds the complete policy with all statements
   */
  public buildPolicy(): PolicyStatement[] {
    this.statements = [];

    // Add main access statement
    this.statements.push(this.buildMainStatement());

    return this.statements;
  }

  /**
   * Creates a CDKTF IAM policy document
   */
  public createPolicyDocument(
    scope: Construct,
    id: string,
    provider: AwsProvider
  ): DataAwsIamPolicyDocument {
    const statements = this.buildPolicy();

    return new DataAwsIamPolicyDocument(scope, id, {
      statement: statements.map(stmt => ({
        effect: stmt.effect,
        principals: stmt.principals,
        actions: stmt.actions,
        resources: stmt.resources,
        condition: stmt.conditions,
      })),
      provider,
    });
  }

  /**
   * Creates and attaches an S3 bucket policy
   */
  public createBucketPolicy(
    scope: Construct,
    id: string,
    bucketId: string,
    policyDocument: DataAwsIamPolicyDocument,
    provider: AwsProvider
  ): S3BucketPolicy {
    return new S3BucketPolicy(scope, id, {
      bucket: bucketId,
      policy: policyDocument.json,
      provider,
    });
  }
}

/**
 * Utility functions for common S3 policy patterns
 */
export class S3PolicyUtils {
  /**
   * Creates a read-only policy configuration
   */
  static createReadOnlyPolicy(restrictedPrefix: string = 'app-data/'): S3PolicyConfig {
    return {
      allowedActions: ['s3:GetObject'],
      restrictedPrefix,
      allowObjectOperations: true,
      allowBucketOperations: false,
    };
  }

  /**
   * Creates a read-write policy configuration
   */
  static createReadWritePolicy(restrictedPrefix: string = 'app-data/'): S3PolicyConfig {
    return {
      allowedActions: ['s3:GetObject', 's3:PutObject'],
      restrictedPrefix,
      allowObjectOperations: true,
      allowBucketOperations: false,
    };
  }

  /**
   * Creates a full access policy configuration (with delete permissions)
   */
  static createFullAccessPolicy(restrictedPrefix: string = 'app-data/'): S3PolicyConfig {
    return {
      allowedActions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
      restrictedPrefix,
      allowObjectOperations: true,
      allowBucketOperations: false,
    };
  }

  /**
   * Creates a policy with IP restrictions
   */
  static createIpRestrictedPolicy(
    allowedActions: string[],
    restrictedPrefix: string,
    allowedIps: string[]
  ): S3PolicyConfig {
    return {
      allowedActions,
      restrictedPrefix,
      allowObjectOperations: true,
      allowBucketOperations: false,
      ipRestrictions: {
        allowedIps,
      },
    };
  }

  /**
   * Creates a time-restricted policy
   */
  static createTimeRestrictedPolicy(
    allowedActions: string[],
    restrictedPrefix: string,
    startTime: string,
    endTime: string
  ): S3PolicyConfig {
    return {
      allowedActions,
      restrictedPrefix,
      allowObjectOperations: true,
      allowBucketOperations: false,
      timeRestrictions: {
        startTime,
        endTime,
      },
    };
  }

  /**
   * Validates an S3 action string
   */
  static isValidS3Action(action: string): boolean {
    const validActions = [
      's3:GetObject',
      's3:PutObject',
      's3:DeleteObject',
      's3:GetObjectVersion',
      's3:PutObjectAcl',
      's3:GetObjectAcl',
      's3:ListBucket',
      's3:ListBucketVersions',
      's3:GetBucketLocation',
      's3:GetBucketVersioning',
    ];

    return validActions.includes(action) || action.startsWith('s3:');
  }

  /**
   * Gets the resource ARN for a specific bucket and prefix
   */
  static getResourceArn(bucketName: string, prefix: string = ''): string {
    return `arn:aws:s3:::${bucketName}/${prefix}*`;
  }

  /**
   * Gets the bucket ARN (for bucket-level operations)
   */
  static getBucketArn(bucketName: string): string {
    return `arn:aws:s3:::${bucketName}`;
  }
}
