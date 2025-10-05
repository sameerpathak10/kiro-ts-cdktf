/**
 * TypeScript output management for CDKTF S3 stack
 * Provides strongly-typed outputs with validation and utility functions
 */

import { TerraformOutput } from 'cdktf';
import { Construct } from 'constructs';
import { S3Bucket } from '@cdktf/provider-aws/lib/s3-bucket';
import { OutputConfig } from './interfaces';

/**
 * Interface for S3 stack output values
 */
export interface S3StackOutputs {
  /** The ARN of the S3 bucket */
  bucketArn: string;

  /** The name of the S3 bucket */
  bucketName: string;

  /** The domain name of the S3 bucket */
  bucketDomainName: string;

  /** The AWS region of the S3 bucket */
  bucketRegion: string;

  /** The hosted zone ID of the S3 bucket (for Route53) */
  bucketHostedZoneId?: string;

  /** The regional domain name of the S3 bucket */
  bucketRegionalDomainName?: string;

  /** The website endpoint of the S3 bucket (if website hosting is enabled) */
  bucketWebsiteEndpoint?: string;

  /** The website domain of the S3 bucket (if website hosting is enabled) */
  bucketWebsiteDomain?: string;
}

/**
 * Interface for output metadata
 */
export interface OutputMetadata {
  /** The output key/name */
  key: string;

  /** Human-readable description */
  description: string;

  /** Whether the output is sensitive */
  sensitive?: boolean;

  /** Output value type */
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';

  /** Tags for categorizing outputs */
  tags?: string[];
}

/**
 * S3 output manager class for creating and managing CDKTF outputs
 */
export class S3OutputManager {
  private readonly scope: Construct;
  private readonly bucket: S3Bucket;
  private readonly config: OutputConfig;
  private readonly outputs: Map<string, TerraformOutput> = new Map();

  constructor(scope: Construct, bucket: S3Bucket, config: Partial<OutputConfig> = {}) {
    this.scope = scope;
    this.bucket = bucket;
    this.config = {
      outputBucketArn: true,
      outputBucketName: true,
      outputBucketDomainName: true,
      outputBucketRegion: true,
      ...config,
    };
  }

  /**
   * Creates all configured outputs based on the output configuration
   */
  public createOutputs(): void {
    if (this.config.outputBucketArn) {
      this.createBucketArnOutput();
    }

    if (this.config.outputBucketName) {
      this.createBucketNameOutput();
    }

    if (this.config.outputBucketDomainName) {
      this.createBucketDomainNameOutput();
    }

    if (this.config.outputBucketRegion) {
      this.createBucketRegionOutput();
    }

    // Create additional useful outputs
    this.createBucketHostedZoneIdOutput();
    this.createBucketRegionalDomainNameOutput();
  }

  /**
   * Creates strongly-typed bucket ARN output with TypeScript type annotations
   */
  private createBucketArnOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-arn',
      description: 'The Amazon Resource Name (ARN) of the S3 bucket',
      type: 'string',
      tags: ['s3', 'arn', 'resource'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.arn,
      description: metadata.description,
      sensitive: metadata.sensitive || false,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates strongly-typed bucket name output
   */
  private createBucketNameOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-name',
      description: 'The name of the S3 bucket',
      type: 'string',
      tags: ['s3', 'name'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.bucket,
      description: metadata.description,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates bucket domain name output with type annotations
   */
  private createBucketDomainNameOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-domain-name',
      description: 'The bucket domain name of the S3 bucket (virtual-hosted-style)',
      type: 'string',
      tags: ['s3', 'domain', 'dns'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.bucketDomainName,
      description: metadata.description,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates bucket region output with type safety
   */
  private createBucketRegionOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-region',
      description: 'The AWS region where the S3 bucket is located',
      type: 'string',
      tags: ['s3', 'region', 'aws'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.region,
      description: metadata.description,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates bucket hosted zone ID output (useful for Route53 integration)
   */
  private createBucketHostedZoneIdOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-hosted-zone-id',
      description: 'The Route 53 Hosted Zone ID for the S3 bucket region',
      type: 'string',
      tags: ['s3', 'route53', 'dns', 'zone'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.hostedZoneId,
      description: metadata.description,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates bucket regional domain name output
   */
  private createBucketRegionalDomainNameOutput(): TerraformOutput {
    const metadata: OutputMetadata = {
      key: 'bucket-regional-domain-name',
      description: 'The bucket regional domain name of the S3 bucket',
      type: 'string',
      tags: ['s3', 'domain', 'regional'],
    };

    const output = new TerraformOutput(this.scope, metadata.key, {
      value: this.bucket.bucketRegionalDomainName,
      description: metadata.description,
    });

    this.outputs.set(metadata.key, output);
    return output;
  }

  /**
   * Creates a custom output with type safety and validation
   */
  public createCustomOutput(
    key: string,
    value: string,
    metadata: Partial<OutputMetadata> = {}
  ): TerraformOutput {
    const fullMetadata: OutputMetadata = {
      key,
      description: metadata.description || `Custom output: ${key}`,
      type: metadata.type || 'string',
      sensitive: metadata.sensitive || false,
      tags: metadata.tags || ['custom'],
    };

    const output = new TerraformOutput(this.scope, key, {
      value,
      description: fullMetadata.description,
      sensitive: fullMetadata.sensitive,
    });

    this.outputs.set(key, output);
    return output;
  }

  /**
   * Gets an output by key
   */
  public getOutput(key: string): TerraformOutput | undefined {
    return this.outputs.get(key);
  }

  /**
   * Gets all created outputs
   */
  public getAllOutputs(): Map<string, TerraformOutput> {
    return new Map(this.outputs);
  }

  /**
   * Gets output metadata for documentation purposes
   */
  public getOutputMetadata(): OutputMetadata[] {
    const metadata: OutputMetadata[] = [];

    if (this.config.outputBucketArn) {
      metadata.push({
        key: 'bucket-arn',
        description: 'The Amazon Resource Name (ARN) of the S3 bucket',
        type: 'string',
        tags: ['s3', 'arn', 'resource'],
      });
    }

    if (this.config.outputBucketName) {
      metadata.push({
        key: 'bucket-name',
        description: 'The name of the S3 bucket',
        type: 'string',
        tags: ['s3', 'name'],
      });
    }

    if (this.config.outputBucketDomainName) {
      metadata.push({
        key: 'bucket-domain-name',
        description: 'The bucket domain name of the S3 bucket (virtual-hosted-style)',
        type: 'string',
        tags: ['s3', 'domain', 'dns'],
      });
    }

    if (this.config.outputBucketRegion) {
      metadata.push({
        key: 'bucket-region',
        description: 'The AWS region where the S3 bucket is located',
        type: 'string',
        tags: ['s3', 'region', 'aws'],
      });
    }

    // Add additional outputs
    metadata.push(
      {
        key: 'bucket-hosted-zone-id',
        description: 'The Route 53 Hosted Zone ID for the S3 bucket region',
        type: 'string',
        tags: ['s3', 'route53', 'dns', 'zone'],
      },
      {
        key: 'bucket-regional-domain-name',
        description: 'The bucket regional domain name of the S3 bucket',
        type: 'string',
        tags: ['s3', 'domain', 'regional'],
      }
    );

    return metadata;
  }

  /**
   * Validates output configuration
   */
  public validateConfiguration(): { isValid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if at least one output is enabled
    const hasAnyOutput = Object.values(this.config).some(value => value === true);
    if (!hasAnyOutput) {
      warnings.push('No outputs are enabled - consider enabling at least bucket ARN output');
    }

    // Validate bucket reference
    if (!this.bucket) {
      errors.push('S3 bucket reference is required for creating outputs');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

/**
 * Utility functions for working with S3 outputs
 */
export class S3OutputUtils {
  /**
   * Creates a default output configuration
   */
  static createDefaultConfig(): OutputConfig {
    return {
      outputBucketArn: true,
      outputBucketName: true,
      outputBucketDomainName: true,
      outputBucketRegion: true,
    };
  }

  /**
   * Creates a minimal output configuration (only essential outputs)
   */
  static createMinimalConfig(): OutputConfig {
    return {
      outputBucketArn: true,
      outputBucketName: true,
      outputBucketDomainName: false,
      outputBucketRegion: false,
    };
  }

  /**
   * Creates a comprehensive output configuration (all outputs)
   */
  static createComprehensiveConfig(): OutputConfig {
    return {
      outputBucketArn: true,
      outputBucketName: true,
      outputBucketDomainName: true,
      outputBucketRegion: true,
    };
  }

  /**
   * Formats an ARN for display purposes
   */
  static formatArn(arn: string): {
    service: string;
    region: string;
    account: string;
    resource: string;
  } {
    const parts = arn.split(':');
    if (parts.length < 6) {
      throw new Error('Invalid ARN format');
    }

    return {
      service: parts[2],
      region: parts[3],
      account: parts[4],
      resource: parts.slice(5).join(':'),
    };
  }

  /**
   * Generates a bucket URL from bucket name and region
   */
  static generateBucketUrl(
    bucketName: string,
    region: string,
    useRegionalEndpoint: boolean = false
  ): string {
    if (useRegionalEndpoint) {
      return `https://${bucketName}.s3.${region}.amazonaws.com`;
    }
    return `https://${bucketName}.s3.amazonaws.com`;
  }

  /**
   * Generates a console URL for the S3 bucket
   */
  static generateConsoleUrl(bucketName: string, region: string): string {
    return `https://s3.console.aws.amazon.com/s3/buckets/${bucketName}?region=${region}`;
  }

  /**
   * Validates an S3 bucket ARN
   */
  static isValidS3Arn(arn: string): boolean {
    try {
      const formatted = this.formatArn(arn);
      return formatted.service === 's3' && formatted.resource.length > 0;
    } catch {
      return false;
    }
  }
}
