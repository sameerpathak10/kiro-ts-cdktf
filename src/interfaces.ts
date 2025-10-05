/**
 * TypeScript interfaces for S3 Terraform configuration
 * Provides type safety and compile-time validation for all configuration options
 */

/**
 * Configuration interface for S3 bucket settings
 */
export interface BucketConfig {
  /** The name of the S3 bucket */
  bucketName: string;

  /** Environment tag for the bucket (e.g., 'dev', 'staging', 'prod') */
  environment?: string;

  /** Whether to allow bucket deletion even when it contains objects */
  forceDestroy?: boolean;

  /** Enable versioning on the S3 bucket */
  enableVersioning: boolean;

  /** Enable server-side encryption on the S3 bucket */
  enableEncryption: boolean;

  /** The encryption algorithm to use (default: AES256) */
  encryptionAlgorithm?: 'AES256' | 'aws:kms';

  /** KMS key ID for encryption (only used when encryptionAlgorithm is 'aws:kms') */
  kmsKeyId?: string;

  /** Additional tags to apply to the bucket */
  additionalTags?: Record<string, string>;
}

/**
 * Configuration interface for IAM policy settings
 */
export interface PolicyConfig {
  /** List of allowed S3 actions */
  allowedActions: string[];

  /** The prefix path that restricts access (e.g., 'app-data/') */
  restrictedPrefix: string;

  /** Principal that the policy applies to (default: '*' for all) */
  principal?: string;

  /** Additional conditions for the policy */
  conditions?: Record<string, unknown>;
}

/**
 * Stack properties interface for the S3 stack
 */
export interface StackProps {
  /** S3 bucket configuration */
  bucketConfig: BucketConfig;

  /** IAM policy configuration */
  policyConfig: PolicyConfig;

  /** AWS region for deployment */
  region: string;

  /** AWS account ID (optional, for validation) */
  accountId?: string;

  /** Stack name prefix */
  stackName?: string;
}

/**
 * Output configuration interface
 */
export interface OutputConfig {
  /** Whether to output the bucket ARN */
  outputBucketArn: boolean;

  /** Whether to output the bucket name */
  outputBucketName: boolean;

  /** Whether to output the bucket domain name */
  outputBucketDomainName: boolean;

  /** Whether to output the bucket region */
  outputBucketRegion: boolean;
}

/**
 * Environment-specific configuration interface
 */
export interface EnvironmentConfig {
  /** Environment name */
  name: string;

  /** Environment-specific bucket configuration overrides */
  bucketOverrides?: Partial<BucketConfig>;

  /** Environment-specific policy configuration overrides */
  policyOverrides?: Partial<PolicyConfig>;

  /** Environment-specific AWS region */
  region?: string;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  /** Whether the validation passed */
  isValid: boolean;

  /** List of validation errors */
  errors: string[];

  /** List of validation warnings */
  warnings: string[];
}

/**
 * S3 bucket naming validation interface
 */
export interface BucketNamingRules {
  /** Minimum length for bucket names */
  minLength: number;

  /** Maximum length for bucket names */
  maxLength: number;

  /** Allowed characters pattern */
  allowedPattern: RegExp;

  /** Disallowed patterns */
  disallowedPatterns: RegExp[];
}
