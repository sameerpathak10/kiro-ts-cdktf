/**
 * S3Stack implementation using CDKTF constructs
 * Provides type-safe infrastructure as code for AWS S3 bucket with security controls
 */

import { Construct } from 'constructs';
import { TerraformStack } from 'cdktf';
import { AwsProvider } from '@cdktf/provider-aws/lib/provider';
import { S3Bucket } from '@cdktf/provider-aws/lib/s3-bucket';
import { S3BucketVersioningA } from '@cdktf/provider-aws/lib/s3-bucket-versioning';
import { S3BucketServerSideEncryptionConfigurationA } from '@cdktf/provider-aws/lib/s3-bucket-server-side-encryption-configuration';
import { S3BucketPublicAccessBlock } from '@cdktf/provider-aws/lib/s3-bucket-public-access-block';
import { DataAwsIamPolicyDocument } from '@cdktf/provider-aws/lib/data-aws-iam-policy-document';
import { S3BucketPolicy } from '@cdktf/provider-aws/lib/s3-bucket-policy';

import { StackConfiguration } from './config';
import { S3PolicyBuilder } from './iam-policy';
import { S3OutputManager, S3OutputUtils } from './outputs';

/**
 * S3Stack class extending TerraformStack with type-safe configuration
 */
export class S3Stack extends TerraformStack {
    // AWS Provider
    private readonly awsProvider: AwsProvider;

    // S3 Resources
    private readonly s3Bucket: S3Bucket;
    private readonly s3BucketVersioning: S3BucketVersioningA;
    private readonly s3BucketEncryption: S3BucketServerSideEncryptionConfigurationA;
    private readonly s3BucketPublicAccessBlock: S3BucketPublicAccessBlock;

    // IAM Policy Resources
    private readonly iamPolicyDocument: DataAwsIamPolicyDocument;
    private readonly s3BucketPolicy: S3BucketPolicy;

    // Configuration
    private readonly config: StackConfiguration;

    // Output Manager
    private readonly outputManager: S3OutputManager;

    /**
     * Constructor for S3Stack with typed configuration parameters
     * @param scope - The scope in which to define this construct
     * @param id - The scoped construct ID
     * @param config - Stack configuration with type safety
     */
    constructor(scope: Construct, id: string, config: StackConfiguration) {
        super(scope, id);

        this.config = config;

        // Validate configuration before proceeding
        const validation = this.config.validate();
        if (!validation.isValid) {
            throw new Error(`Invalid stack configuration: ${validation.errors.join(', ')}`);
        }

        // Log warnings if any
        if (validation.warnings.length > 0) {
            console.warn('Configuration warnings:');
            validation.warnings.forEach(warning => console.warn(`  - ${warning}`));
        }

        // Initialize AWS provider with version constraints
        this.awsProvider = this.createAwsProvider();

        // Create S3 bucket resources
        this.s3Bucket = this.createS3Bucket();
        this.s3BucketVersioning = this.createS3BucketVersioning();
        this.s3BucketEncryption = this.createS3BucketEncryption();
        this.s3BucketPublicAccessBlock = this.createS3BucketPublicAccessBlock();

        // Create IAM policy resources
        this.iamPolicyDocument = this.createIamPolicyDocument();
        this.s3BucketPolicy = this.createS3BucketPolicy();

        // Initialize output manager and create outputs
        this.outputManager = new S3OutputManager(
            this,
            this.s3Bucket,
            S3OutputUtils.createDefaultConfig()
        );
        this.createOutputs();
    }

    /**
     * Creates and configures the AWS provider with version constraints
     */
    private createAwsProvider(): AwsProvider {
        return new AwsProvider(this, 'aws', {
            region: this.config.region,
            // Add version constraints and other provider configuration
            defaultTags: [
                {
                    tags: {
                        ManagedBy: 'CDKTF',
                        Project: 'S3-Terraform-Config',
                        Environment: this.config.bucketConfig.environment || 'development',
                    },
                },
            ],
        });
    }

    /**
     * Creates the primary S3 bucket resource with type-safe configuration
     */
    private createS3Bucket(): S3Bucket {
        const bucketConfig = this.config.bucketConfig;

        return new S3Bucket(this, 'bucket', {
            bucket: bucketConfig.bucketName,
            forceDestroy: bucketConfig.forceDestroy || false,
            tags: this.getBucketTags(),
            provider: this.awsProvider,
        });
    }

    /**
     * Gets the complete set of tags for the S3 bucket
     */
    private getBucketTags(): Record<string, string> {
        if (this.config.bucketConfig instanceof Object && 'getTags' in this.config.bucketConfig) {
            // If it's a BucketConfiguration instance, use its getTags method
            return (this.config.bucketConfig as { getTags(): Record<string, string> }).getTags();
        }

        // Fallback for plain objects
        const defaultTags = {
            Environment: this.config.bucketConfig.environment || 'development',
            ManagedBy: 'CDKTF',
            Project: 'S3-Terraform-Config',
        };

        return {
            ...defaultTags,
            ...this.config.bucketConfig.additionalTags,
        };
    }

    /**
     * Creates S3 bucket versioning configuration with TypeScript validation
     */
    private createS3BucketVersioning(): S3BucketVersioningA {
        if (!this.config.bucketConfig.enableVersioning) {
            throw new Error('Versioning is required but disabled in configuration');
        }

        return new S3BucketVersioningA(this, 'bucket-versioning', {
            bucket: this.s3Bucket.id,
            versioningConfiguration: {
                status: 'Enabled',
            },
            provider: this.awsProvider,
        });
    }

    /**
     * Creates S3 bucket server-side encryption configuration with type-safe settings
     */
    private createS3BucketEncryption(): S3BucketServerSideEncryptionConfigurationA {
        if (!this.config.bucketConfig.enableEncryption) {
            throw new Error('Encryption is required but disabled in configuration');
        }

        const encryptionConfig = this.getEncryptionConfiguration();

        return new S3BucketServerSideEncryptionConfigurationA(this, 'bucket-encryption', {
            bucket: this.s3Bucket.id,
            rule: [
                {
                    applyServerSideEncryptionByDefault: {
                        sseAlgorithm: encryptionConfig.algorithm,
                        kmsMasterKeyId: encryptionConfig.kmsKeyId,
                    },
                    bucketKeyEnabled: encryptionConfig.bucketKeyEnabled,
                },
            ],
            provider: this.awsProvider,
        });
    }

    /**
     * Gets the encryption configuration based on the bucket config
     */
    private getEncryptionConfiguration(): {
        algorithm: string;
        kmsKeyId?: string;
        bucketKeyEnabled?: boolean;
    } {
        const bucketConfig = this.config.bucketConfig;

        if (bucketConfig.encryptionAlgorithm === 'aws:kms') {
            return {
                algorithm: 'aws:kms',
                kmsKeyId: bucketConfig.kmsKeyId,
                bucketKeyEnabled: true, // Enable S3 Bucket Key for cost optimization
            };
        }

        return {
            algorithm: 'AES256',
        };
    }

    /**
     * Creates S3 bucket public access block with compile-time validation
     */
    private createS3BucketPublicAccessBlock(): S3BucketPublicAccessBlock {
        return new S3BucketPublicAccessBlock(this, 'bucket-public-access-block', {
            bucket: this.s3Bucket.id,
            blockPublicAcls: true,
            blockPublicPolicy: false,
            ignorePublicAcls: true,
            restrictPublicBuckets: true,
            provider: this.awsProvider,
        });
    }

    /**
     * Creates IAM policy document with TypeScript interfaces and compile-time validation
     * Uses the enhanced S3PolicyBuilder for better modularity and features
     */
    private createIamPolicyDocument(): DataAwsIamPolicyDocument {
        const policyBuilder = new S3PolicyBuilder(this.config.bucketConfig.bucketName, {
            ...this.config.policyConfig,
            allowObjectOperations: true,
            allowBucketOperations: false,
        });

        return policyBuilder.createPolicyDocument(this, 'bucket-policy-document', this.awsProvider);
    }

    /**
     * Creates S3 bucket policy with type safety and strongly-typed references
     * Uses the enhanced S3PolicyBuilder for consistent policy management
     */
    private createS3BucketPolicy(): S3BucketPolicy {
        const policyBuilder = new S3PolicyBuilder(this.config.bucketConfig.bucketName, {
            ...this.config.policyConfig,
            allowObjectOperations: true,
            allowBucketOperations: false,
        });

        return policyBuilder.createBucketPolicy(
            this,
            'bucket-policy',
            this.s3Bucket.id,
            this.iamPolicyDocument,
            this.awsProvider
        );
    }

    /**
     * Creates strongly-typed outputs for bucket information using the enhanced output manager
     */
    private createOutputs(): void {
        // Validate output configuration
        const validation = this.outputManager.validateConfiguration();
        if (!validation.isValid) {
            throw new Error(`Invalid output configuration: ${validation.errors.join(', ')}`);
        }

        // Log warnings if any
        if (validation.warnings.length > 0) {
            console.warn('Output configuration warnings:');
            validation.warnings.forEach(warning => console.warn(`  - ${warning}`));
        }

        // Create all configured outputs
        this.outputManager.createOutputs();

        // Create additional custom outputs based on configuration
        this.createCustomOutputs();
    }

    /**
     * Creates additional custom outputs based on stack configuration
     */
    private createCustomOutputs(): void {
        const bucketName = this.config.bucketConfig.bucketName;
        const region = this.config.region;

        // Create bucket URL output
        const bucketUrl = S3OutputUtils.generateBucketUrl(bucketName, region, true);
        this.outputManager.createCustomOutput('bucket-url', bucketUrl, {
            description: 'The HTTPS URL of the S3 bucket',
            type: 'string',
            tags: ['s3', 'url', 'https'],
        });

        // Create console URL output
        const consoleUrl = S3OutputUtils.generateConsoleUrl(bucketName, region);
        this.outputManager.createCustomOutput('bucket-console-url', consoleUrl, {
            description: 'The AWS Console URL for the S3 bucket',
            type: 'string',
            tags: ['s3', 'console', 'aws'],
        });

        // Create environment-specific output
        if (this.config.bucketConfig.environment) {
            this.outputManager.createCustomOutput(
                'bucket-environment',
                this.config.bucketConfig.environment,
                {
                    description: 'The environment tag of the S3 bucket',
                    type: 'string',
                    tags: ['s3', 'environment', 'tag'],
                }
            );
        }
    }

    /**
     * Public getter for the S3 bucket resource
     */
    public get bucket(): S3Bucket {
        return this.s3Bucket;
    }

    /**
     * Public getter for the bucket ARN
     */
    public get bucketArn(): string {
        return this.s3Bucket.arn;
    }

    /**
     * Public getter for the bucket name
     */
    public get bucketName(): string {
        return this.s3Bucket.bucket;
    }

    /**
     * Public getter for the stack configuration
     */
    public get stackConfig(): StackConfiguration {
        return this.config;
    }

    /**
     * Public getter for the output manager
     */
    public get outputs(): S3OutputManager {
        return this.outputManager;
    }
}
