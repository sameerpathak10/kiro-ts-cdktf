/**
 * Configuration classes with compile-time and runtime validation
 * Provides centralized configuration management with type safety
 */

import {
  BucketConfig,
  PolicyConfig,
  StackProps,
  EnvironmentConfig,
  ValidationResult,
  BucketNamingRules,
} from './interfaces';

/**
 * S3 bucket naming validation rules based on AWS requirements
 */
export const BUCKET_NAMING_RULES: BucketNamingRules = {
  minLength: 3,
  maxLength: 63,
  allowedPattern: /^[a-z0-9][a-z0-9.-]*[a-z0-9]$/,
  disallowedPatterns: [
    /\.\./, // No consecutive periods
    /^xn--/, // No xn-- prefix
    /^sthree-/, // No sthree- prefix
    /-s3alias$/, // No -s3alias suffix
    /^\d+\.\d+\.\d+\.\d+$/, // No IP address format
  ],
};

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG = {
  BUCKET_NAME: 'kiro-ts-cdktf-sameer',
  ENVIRONMENT: 'development',
  FORCE_DESTROY: false,
  ENABLE_VERSIONING: true,
  ENABLE_ENCRYPTION: true,
  ENCRYPTION_ALGORITHM: 'AES256' as const,
  ALLOWED_ACTIONS: ['s3:GetObject', 's3:PutObject'] as string[],
  RESTRICTED_PREFIX: 'app-data/',
  PRINCIPAL: '*',
  REGION: 'us-east-1',
  STACK_NAME: 's3-stack',
} as const;

/**
 * Configuration class for S3 bucket with validation
 */
export class BucketConfiguration implements BucketConfig {
  public readonly bucketName: string;
  public readonly environment?: string;
  public readonly forceDestroy?: boolean;
  public readonly enableVersioning: boolean;
  public readonly enableEncryption: boolean;
  public readonly encryptionAlgorithm?: 'AES256' | 'aws:kms';
  public readonly kmsKeyId?: string;
  public readonly additionalTags?: Record<string, string>;

  constructor(config: Partial<BucketConfig> = {}) {
    // Set defaults and override with provided config
    this.bucketName = config.bucketName || DEFAULT_CONFIG.BUCKET_NAME;
    this.environment = config.environment || DEFAULT_CONFIG.ENVIRONMENT;
    this.forceDestroy = config.forceDestroy ?? DEFAULT_CONFIG.FORCE_DESTROY;
    this.enableVersioning = config.enableVersioning ?? DEFAULT_CONFIG.ENABLE_VERSIONING;
    this.enableEncryption = config.enableEncryption ?? DEFAULT_CONFIG.ENABLE_ENCRYPTION;
    this.encryptionAlgorithm = config.encryptionAlgorithm || DEFAULT_CONFIG.ENCRYPTION_ALGORITHM;
    this.kmsKeyId = config.kmsKeyId;
    this.additionalTags = config.additionalTags || {};

    // Validate configuration
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Invalid bucket configuration: ${validation.errors.join(', ')}`);
    }
  }

  /**
   * Validates the bucket configuration
   */
  public validate(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate bucket name
    const bucketValidation = this.validateBucketName(this.bucketName);
    if (!bucketValidation.isValid) {
      errors.push(...bucketValidation.errors);
    }
    warnings.push(...bucketValidation.warnings);

    // Validate encryption settings
    if (this.enableEncryption && this.encryptionAlgorithm === 'aws:kms' && !this.kmsKeyId) {
      warnings.push(
        'KMS encryption enabled but no KMS key ID provided. Will use default AWS managed key.'
      );
    }

    // Validate environment
    if (this.environment && !/^[a-zA-Z0-9-_]+$/.test(this.environment)) {
      errors.push(
        'Environment name can only contain alphanumeric characters, hyphens, and underscores'
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validates S3 bucket name according to AWS naming rules
   */
  private validateBucketName(bucketName: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check length
    if (bucketName.length < BUCKET_NAMING_RULES.minLength) {
      errors.push(`Bucket name must be at least ${BUCKET_NAMING_RULES.minLength} characters long`);
    }
    if (bucketName.length > BUCKET_NAMING_RULES.maxLength) {
      errors.push(
        `Bucket name must be no more than ${BUCKET_NAMING_RULES.maxLength} characters long`
      );
    }

    // Check allowed pattern
    if (!BUCKET_NAMING_RULES.allowedPattern.test(bucketName)) {
      errors.push(
        'Bucket name must start and end with a letter or number, and contain only lowercase letters, numbers, periods, and hyphens'
      );
    }

    // Check disallowed patterns
    for (const pattern of BUCKET_NAMING_RULES.disallowedPatterns) {
      if (pattern.test(bucketName)) {
        errors.push(`Bucket name contains disallowed pattern: ${pattern.source}`);
      }
    }

    // Additional AWS-specific checks
    if (bucketName.includes('..')) {
      errors.push('Bucket name cannot contain consecutive periods');
    }

    if (bucketName.includes('.-') || bucketName.includes('-.')) {
      warnings.push(
        'Bucket name contains period adjacent to hyphen, which may cause issues with SSL certificates'
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Gets the full set of tags including default tags
   */
  public getTags(): Record<string, string> {
    const defaultTags = {
      Environment: this.environment || DEFAULT_CONFIG.ENVIRONMENT,
      ManagedBy: 'CDKTF',
      Project: 'S3-Terraform-Config',
    };

    return {
      ...defaultTags,
      ...this.additionalTags,
    };
  }
}

/**
 * Configuration class for IAM policy with validation
 */
export class PolicyConfiguration implements PolicyConfig {
  public readonly allowedActions: string[];
  public readonly restrictedPrefix: string;
  public readonly principal?: string;
  public readonly conditions?: Record<string, unknown>;

  constructor(config: Partial<PolicyConfig> = {}) {
    this.allowedActions = config.allowedActions || DEFAULT_CONFIG.ALLOWED_ACTIONS;
    this.restrictedPrefix = config.restrictedPrefix || DEFAULT_CONFIG.RESTRICTED_PREFIX;
    this.principal = config.principal || DEFAULT_CONFIG.PRINCIPAL;
    this.conditions = config.conditions;

    // Validate configuration
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Invalid policy configuration: ${validation.errors.join(', ')}`);
    }
  }

  /**
   * Validates the policy configuration
   */
  public validate(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate allowed actions
    if (!this.allowedActions || this.allowedActions.length === 0) {
      errors.push('At least one allowed action must be specified');
    }

    for (const action of this.allowedActions) {
      if (!action.startsWith('s3:')) {
        warnings.push(`Action '${action}' does not appear to be an S3 action`);
      }
    }

    // Validate restricted prefix
    if (!this.restrictedPrefix) {
      warnings.push('No restricted prefix specified - policy will apply to entire bucket');
    } else if (!this.restrictedPrefix.endsWith('/')) {
      warnings.push('Restricted prefix should typically end with "/" to match directory structure');
    }

    // Validate principal
    if (this.principal === '*') {
      warnings.push('Using wildcard principal (*) allows access from any AWS account');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Gets the resource ARN pattern for the policy
   */
  public getResourceArn(bucketName: string): string {
    return `arn:aws:s3:::${bucketName}/${this.restrictedPrefix}*`;
  }
}

/**
 * Main stack configuration class
 */
export class StackConfiguration implements StackProps {
  public readonly bucketConfig: BucketConfig;
  public readonly policyConfig: PolicyConfig;
  public readonly region: string;
  public readonly accountId?: string;
  public readonly stackName?: string;

  constructor(props: Partial<StackProps> = {}) {
    this.bucketConfig = props.bucketConfig || new BucketConfiguration();
    this.policyConfig = props.policyConfig || new PolicyConfiguration();
    this.region = props.region || DEFAULT_CONFIG.REGION;
    this.accountId = props.accountId;
    this.stackName = props.stackName || DEFAULT_CONFIG.STACK_NAME;

    // Validate the complete configuration
    const validation = this.validate();
    if (!validation.isValid) {
      throw new Error(`Invalid stack configuration: ${validation.errors.join(', ')}`);
    }
  }

  /**
   * Validates the complete stack configuration
   */
  public validate(): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate bucket configuration
    if (this.bucketConfig instanceof BucketConfiguration) {
      const bucketValidation = this.bucketConfig.validate();
      errors.push(...bucketValidation.errors);
      warnings.push(...bucketValidation.warnings);
    }

    // Validate policy configuration
    if (this.policyConfig instanceof PolicyConfiguration) {
      const policyValidation = this.policyConfig.validate();
      errors.push(...policyValidation.errors);
      warnings.push(...policyValidation.warnings);
    }

    // Validate region
    if (!this.region || !/^[a-z0-9-]+$/.test(this.region)) {
      errors.push('Invalid AWS region format');
    }

    // Validate account ID if provided
    if (this.accountId && !/^\d{12}$/.test(this.accountId)) {
      errors.push('AWS account ID must be exactly 12 digits');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Creates a configuration for a specific environment
   */
  public static forEnvironment(env: EnvironmentConfig): StackConfiguration {
    const bucketConfig = new BucketConfiguration({
      ...DEFAULT_CONFIG,
      environment: env.name,
      ...env.bucketOverrides,
    });

    const policyConfig = new PolicyConfiguration({
      allowedActions: DEFAULT_CONFIG.ALLOWED_ACTIONS,
      restrictedPrefix: DEFAULT_CONFIG.RESTRICTED_PREFIX,
      principal: DEFAULT_CONFIG.PRINCIPAL,
      ...env.policyOverrides,
    });

    return new StackConfiguration({
      bucketConfig,
      policyConfig,
      region: env.region || DEFAULT_CONFIG.REGION,
      stackName: `${DEFAULT_CONFIG.STACK_NAME}-${env.name}`,
    });
  }
}

/**
 * Utility function to create a development configuration
 */
export function createDevelopmentConfig(overrides: Partial<StackProps> = {}): StackConfiguration {
  return StackConfiguration.forEnvironment({
    name: 'development',
    bucketOverrides: {
      forceDestroy: true, // Allow easy cleanup in development
    },
    ...overrides,
  });
}

/**
 * Utility function to create a production configuration
 */
export function createProductionConfig(overrides: Partial<StackProps> = {}): StackConfiguration {
  return StackConfiguration.forEnvironment({
    name: 'production',
    bucketOverrides: {
      forceDestroy: false, // Prevent accidental deletion in production
      additionalTags: {
        CriticalData: 'true',
        BackupRequired: 'true',
      },
    },
    ...overrides,
  });
}
