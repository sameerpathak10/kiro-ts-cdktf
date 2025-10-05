# Usage Examples

This document provides comprehensive examples of how to use the S3 Terraform CDKTF configuration in various scenarios.

## Table of Contents

1. [Basic Usage](#basic-usage)
2. [Environment-Specific Configurations](#environment-specific-configurations)
3. [Advanced IAM Policy Examples](#advanced-iam-policy-examples)
4. [Output Management Examples](#output-management-examples)
5. [Custom Configuration Examples](#custom-configuration-examples)
6. [Security Patterns](#security-patterns)
7. [Multi-Environment Deployment](#multi-environment-deployment)
8. [Troubleshooting Examples](#troubleshooting-examples)

## Basic Usage

### Simple Development Setup

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Synthesize with default settings
npm run synth
```

This creates a development environment with:
- Bucket name: `kiro-ts-cdktf-sameer`
- Region: `us-east-1`
- Versioning: Enabled
- Encryption: AES256
- Force destroy: Enabled (for easy cleanup)

### Quick Production Deployment

```bash
# Set environment to production
NODE_ENV=production npm run synth

# Navigate to generated stack
cd cdktf.out/stacks/s3-stack-production

# Initialize and apply
terraform init
terraform plan
terraform apply
```

## Environment-Specific Configurations

### Development Environment

```bash
# Development with custom bucket name
NODE_ENV=development \
BUCKET_NAME=my-dev-bucket-$(whoami) \
npm run synth
```

**Features:**
- `forceDestroy: true` - Easy cleanup
- Development-specific tags
- Relaxed security for testing

### Staging Environment

```bash
# Staging environment
NODE_ENV=staging \
BUCKET_NAME=my-app-staging \
AWS_REGION=us-west-2 \
npm run synth
```

**Features:**
- Balanced security settings
- Staging-specific prefix (`staging-data/`)
- Moderate access controls

### Production Environment

```bash
# Production with KMS encryption
NODE_ENV=production \
BUCKET_NAME=my-app-prod \
AWS_REGION=us-east-1 \
npm run synth
```

**Features:**
- `forceDestroy: false` - Prevent accidental deletion
- KMS encryption support
- Compliance-ready configuration
- Production-specific tags

## Advanced IAM Policy Examples

### Read-Only Access Policy

```typescript
// examples/read-only-policy.ts
import { S3PolicyUtils } from '../src/iam-policy';

const readOnlyConfig = S3PolicyUtils.createReadOnlyPolicy('analytics-data/');
console.log('Read-only policy created for analytics data');
```

### IP-Restricted Access

```typescript
// examples/ip-restricted-policy.ts
import { S3PolicyUtils } from '../src/iam-policy';

const ipRestrictedConfig = S3PolicyUtils.createIpRestrictedPolicy(
  ['s3:GetObject', 's3:PutObject'],
  'secure-data/',
  ['192.168.1.0/24', '10.0.0.0/8'] // Corporate network ranges
);
```

### Time-Based Access Control

```typescript
// examples/time-restricted-policy.ts
import { S3PolicyBuilder } from '../src/iam-policy';

const timeRestrictedPolicy = new S3PolicyBuilder('my-bucket', {
  allowedActions: ['s3:GetObject'],
  restrictedPrefix: 'business-hours-data/',
  timeRestrictions: {
    startTime: '2024-01-01T09:00:00Z', // 9 AM UTC
    endTime: '2024-12-31T17:00:00Z',   // 5 PM UTC
  },
});
```

### Cross-Account Access

```typescript
// examples/cross-account-policy.ts
import { S3PolicyBuilder } from '../src/iam-policy';

const crossAccountPolicy = new S3PolicyBuilder('shared-bucket', {
  allowedActions: ['s3:GetObject'],
  restrictedPrefix: 'shared/',
  principal: 'arn:aws:iam::123456789012:root', // Trusted account
  conditions: {
    'aws:SourceAccount': '123456789012',
    'aws:SecureTransport': 'true',
  },
});
```

### Compliance Policy with MFA

```typescript
// examples/compliance-policy.ts
import { S3PolicyBuilder } from '../src/iam-policy';

const compliancePolicy = new S3PolicyBuilder('compliance-bucket', {
  allowedActions: ['s3:GetObject', 's3:PutObject'],
  restrictedPrefix: 'compliance-data/',
  principal: 'arn:aws:iam::123456789012:role/ComplianceRole',
  conditions: {
    'aws:MultiFactorAuthPresent': 'true',
    'aws:CloudTrailLogged': 'true',
    'aws:SecureTransport': 'true',
  },
});
```

## Output Management Examples

### Basic Output Configuration

```bash
# Default outputs (ARN, name, domain, region)
npm run synth

# Check generated outputs
cat cdktf.out/stacks/s3-stack-development/cdk.tf.json | jq '.output'
```

### Custom Output Configuration

```typescript
// examples/custom-outputs.ts
import { S3OutputUtils } from '../src/outputs';

// Minimal outputs (only essential)
const minimalConfig = S3OutputUtils.createMinimalConfig();

// Comprehensive outputs (all available)
const comprehensiveConfig = S3OutputUtils.createComprehensiveConfig();
```

### URL Generation Examples

```typescript
// examples/url-generation.ts
import { S3OutputUtils } from '../src/outputs';

const bucketName = 'my-example-bucket';
const region = 'us-west-2';

// Generate various URLs
const standardUrl = S3OutputUtils.generateBucketUrl(bucketName, region, false);
// Result: https://my-example-bucket.s3.amazonaws.com

const regionalUrl = S3OutputUtils.generateBucketUrl(bucketName, region, true);
// Result: https://my-example-bucket.s3.us-west-2.amazonaws.com

const consoleUrl = S3OutputUtils.generateConsoleUrl(bucketName, region);
// Result: https://s3.console.aws.amazon.com/s3/buckets/my-example-bucket?region=us-west-2
```

## Custom Configuration Examples

### Environment Variable Configuration

```bash
# Custom configuration using environment variables
USE_CUSTOM_CONFIG=true \
BUCKET_NAME=my-custom-bucket \
ENABLE_VERSIONING=true \
ENABLE_ENCRYPTION=true \
FORCE_DESTROY=false \
RESTRICTED_PREFIX=secure-data/ \
ALLOWED_ACTIONS=s3:GetObject,s3:PutObject,s3:DeleteObject \
npm run synth
```

### Programmatic Configuration

```typescript
// examples/programmatic-config.ts
import { StackConfiguration, BucketConfiguration, PolicyConfiguration } from '../src/config';

const customConfig = new StackConfiguration({
  bucketConfig: new BucketConfiguration({
    bucketName: 'my-programmatic-bucket',
    environment: 'custom',
    enableVersioning: true,
    enableEncryption: true,
    encryptionAlgorithm: 'aws:kms',
    kmsKeyId: 'arn:aws:kms:us-east-1:123456789012:key/12345678-1234-1234-1234-123456789012',
    additionalTags: {
      Project: 'MyProject',
      Team: 'DevOps',
      CostCenter: '12345',
    },
  }),
  policyConfig: new PolicyConfiguration({
    allowedActions: ['s3:GetObject', 's3:PutObject'],
    restrictedPrefix: 'project-data/',
    principal: 'arn:aws:iam::123456789012:role/ProjectRole',
  }),
  region: 'us-east-1',
  stackName: 'my-custom-stack',
});
```

## Security Patterns

### Defense in Depth

```typescript
// examples/defense-in-depth.ts
import { S3PolicyBuilder } from '../src/iam-policy';

const securePolicy = new S3PolicyBuilder('secure-bucket', {
  allowedActions: ['s3:GetObject'], // Minimal permissions
  restrictedPrefix: 'secure/',      // Path restriction
  principal: 'arn:aws:iam::123456789012:role/SecureRole', // Specific role
  ipRestrictions: {
    allowedIps: ['192.168.1.0/24'], // Network restriction
  },
  timeRestrictions: {
    startTime: '2024-01-01T09:00:00Z', // Time restriction
    endTime: '2024-12-31T17:00:00Z',
  },
  conditions: {
    'aws:SecureTransport': 'true',           // HTTPS only
    'aws:MultiFactorAuthPresent': 'true',    // MFA required
    'aws:CloudTrailLogged': 'true',          // Audit logging
  },
});
```

### Least Privilege Access

```typescript
// examples/least-privilege.ts
import { S3PolicyUtils } from '../src/iam-policy';

// Analytics team - read-only access to specific data
const analyticsPolicy = S3PolicyUtils.createReadOnlyPolicy('analytics/');

// Application - read-write to app data only
const appPolicy = S3PolicyUtils.createReadWritePolicy('app-data/');

// Admin - full access but restricted to admin prefix
const adminPolicy = S3PolicyUtils.createFullAccessPolicy('admin/');
```

### Compliance Patterns

```typescript
// examples/compliance.ts
import { BucketConfiguration } from '../src/config';

// HIPAA-compliant configuration
const hipaaConfig = new BucketConfiguration({
  bucketName: 'hipaa-compliant-bucket',
  environment: 'production',
  enableVersioning: true,
  enableEncryption: true,
  encryptionAlgorithm: 'aws:kms',
  forceDestroy: false,
  additionalTags: {
    Compliance: 'HIPAA',
    DataClassification: 'PHI',
    RetentionPeriod: '7-years',
    BackupRequired: 'true',
  },
});

// SOX-compliant configuration
const soxConfig = new BucketConfiguration({
  bucketName: 'sox-compliant-bucket',
  environment: 'production',
  enableVersioning: true,
  enableEncryption: true,
  forceDestroy: false,
  additionalTags: {
    Compliance: 'SOX',
    DataClassification: 'Financial',
    AuditRequired: 'true',
    ImmutableBackup: 'true',
  },
});
```

## Multi-Environment Deployment

### Automated Multi-Region Deployment

```bash
#!/bin/bash
# examples/multi-region-deploy.sh

regions=("us-east-1" "us-west-2" "eu-west-1")
environments=("development" "staging" "production")

for env in "${environments[@]}"; do
  for region in "${regions[@]}"; do
    echo "Deploying to $env in $region"
    
    NODE_ENV=$env \
    AWS_REGION=$region \
    BUCKET_NAME=my-app-$env-$region \
    npm run synth
    
    # Navigate to stack directory
    cd "cdktf.out/stacks/s3-stack-$env"
    
    # Initialize and apply
    terraform init
    terraform plan -out=tfplan
    terraform apply tfplan
    
    # Return to root
    cd ../../..
  done
done
```

### Environment-Specific Configurations

```typescript
// examples/multi-env-config.ts
import { 
  createDevelopmentConfig, 
  createProductionConfig, 
  StackConfiguration,
  BucketConfiguration 
} from '../src/config';

function createConfigForEnvironment(env: string, region: string): StackConfiguration {
  const baseBucketName = 'my-app';
  
  switch (env) {
    case 'development':
      return createDevelopmentConfig({
        region,
        bucketConfig: new BucketConfiguration({
          bucketName: `${baseBucketName}-dev-${region}`,
          forceDestroy: true,
          additionalTags: { Purpose: 'development' },
        }),
      });
      
    case 'staging':
      return new StackConfiguration({
        bucketConfig: new BucketConfiguration({
          bucketName: `${baseBucketName}-staging-${region}`,
          environment: 'staging',
          forceDestroy: false,
          additionalTags: { Purpose: 'staging' },
        }),
        region,
      });
      
    case 'production':
      return createProductionConfig({
        region,
        bucketConfig: new BucketConfiguration({
          bucketName: `${baseBucketName}-prod-${region}`,
          encryptionAlgorithm: 'aws:kms',
          additionalTags: { 
            Purpose: 'production',
            CriticalData: 'true',
          },
        }),
      });
      
    default:
      throw new Error(`Unknown environment: ${env}`);
  }
}
```

## Troubleshooting Examples

### Debugging Configuration Issues

```bash
# Enable verbose logging
DEBUG=* npm run synth

# Validate configuration without deployment
npm run build
node -e "
  const { StackConfiguration } = require('./dist/src/config');
  const config = new StackConfiguration();
  const validation = config.validate();
  console.log('Valid:', validation.isValid);
  console.log('Errors:', validation.errors);
  console.log('Warnings:', validation.warnings);
"
```

### Handling Bucket Name Conflicts

```bash
# Generate unique bucket name with timestamp
BUCKET_NAME=my-app-$(date +%s) npm run synth

# Use username for uniqueness
BUCKET_NAME=my-app-$(whoami)-dev npm run synth

# Use git branch for feature development
BUCKET_NAME=my-app-$(git branch --show-current) npm run synth
```

### Testing Configuration Changes

```typescript
// examples/test-config.ts
import { StackConfiguration, BucketConfiguration } from '../src/config';

function testConfiguration() {
  try {
    const config = new StackConfiguration({
      bucketConfig: new BucketConfiguration({
        bucketName: 'test-bucket-name',
        enableVersioning: true,
        enableEncryption: true,
      }),
      region: 'us-east-1',
    });
    
    const validation = config.validate();
    
    if (validation.isValid) {
      console.log('✅ Configuration is valid');
    } else {
      console.log('❌ Configuration errors:');
      validation.errors.forEach(error => console.log(`  - ${error}`));
    }
    
    if (validation.warnings.length > 0) {
      console.log('⚠️  Configuration warnings:');
      validation.warnings.forEach(warning => console.log(`  - ${warning}`));
    }
    
  } catch (error) {
    console.error('Configuration test failed:', error);
  }
}

testConfiguration();
```

### Rollback Procedures

```bash
# examples/rollback.sh
#!/bin/bash

# Rollback to previous Terraform state
cd cdktf.out/stacks/s3-stack-production

# Show current state
terraform show

# List available state backups
ls -la terraform.tfstate.backup*

# Rollback to previous state (if needed)
# terraform state pull > current-state.json
# cp terraform.tfstate.backup terraform.tfstate
# terraform plan
# terraform apply

# Or destroy and recreate
# terraform destroy
# cd ../../..
# npm run synth
# cd cdktf.out/stacks/s3-stack-production
# terraform init
# terraform apply
```

### Performance Optimization

```bash
# Parallel synthesis for multiple environments
npm run build

# Synthesize multiple environments in parallel
(NODE_ENV=development npm run synth) &
(NODE_ENV=staging npm run synth) &
(NODE_ENV=production npm run synth) &
wait

echo "All environments synthesized"
```

### Monitoring and Validation

```typescript
// examples/monitoring.ts
import { S3Stack } from '../src/s3-stack';
import { StackConfiguration } from '../src/config';
import { App } from 'cdktf';

function validateStackOutputs() {
  const app = new App();
  const config = new StackConfiguration();
  const stack = new S3Stack(app, 'validation-stack', config);
  
  // Validate outputs
  const outputs = stack.outputs.getAllOutputs();
  console.log(`Stack has ${outputs.size} outputs`);
  
  // Validate configuration
  const validation = stack.stackConfig.validate();
  console.log(`Configuration valid: ${validation.isValid}`);
  
  // Check output metadata
  const metadata = stack.outputs.getOutputMetadata();
  metadata.forEach(meta => {
    console.log(`Output: ${meta.key} (${meta.type}) - ${meta.description}`);
  });
}

validateStackOutputs();
```

## Running Examples

### Configuration Examples
```bash
npm run build
node dist/src/examples.js
```

### IAM Policy Examples
```bash
npm run build
node dist/src/iam-policy-examples.js
```

### Output System Examples
```bash
npm run build
node dist/src/output-examples.js
```

### Custom Examples
```bash
# Create and run your own example
cat > my-example.ts << 'EOF'
import { StackConfiguration, createDevelopmentConfig } from './src/config';

const config = createDevelopmentConfig({
  bucketConfig: {
    bucketName: 'my-test-bucket',
    additionalTags: { Purpose: 'learning' },
  },
});

console.log('Configuration created:', config.bucketConfig.bucketName);
EOF

npm run build
node dist/my-example.js
```

## Best Practices

1. **Always validate configurations** before deployment
2. **Use environment-specific configurations** for different stages
3. **Test with development environment** before production
4. **Monitor outputs and logs** for deployment issues
5. **Use version control** for configuration changes
6. **Document custom configurations** for team members
7. **Regular security reviews** of IAM policies
8. **Backup important configurations** and state files

## Additional Resources

- [CDKTF Documentation](https://developer.hashicorp.com/terraform/cdktf)
- [AWS S3 Best Practices](https://docs.aws.amazon.com/s3/latest/userguide/security-best-practices.html)
- [Terraform AWS Provider](https://registry.terraform.io/providers/hashicorp/aws/latest/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)