# Deployment Guide

This guide provides detailed instructions for deploying the S3 Terraform configuration using CDKTF.

## Prerequisites

Before deploying, ensure you have:

1. **AWS CLI configured** with appropriate credentials
2. **Terraform CLI** installed (version 1.0+)
3. **Node.js** (version 18+) and npm installed
4. **Appropriate AWS permissions** for S3, IAM, and related services

## AWS Permissions Required

Your AWS credentials need the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:CreateBucket",
        "s3:DeleteBucket",
        "s3:GetBucketVersioning",
        "s3:PutBucketVersioning",
        "s3:GetBucketEncryption",
        "s3:PutBucketEncryption",
        "s3:GetBucketPublicAccessBlock",
        "s3:PutBucketPublicAccessBlock",
        "s3:GetBucketPolicy",
        "s3:PutBucketPolicy",
        "s3:DeleteBucketPolicy",
        "s3:ListBucket"
      ],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "iam:GetPolicyDocument",
        "iam:CreatePolicy",
        "iam:DeletePolicy",
        "iam:AttachRolePolicy",
        "iam:DetachRolePolicy"
      ],
      "Resource": "*"
    }
  ]
}
```

## Step-by-Step Deployment

### 1. Prepare the Environment

```bash
# Clone or navigate to the project directory
cd s3-terraform-config

# Install dependencies
npm install

# Build the project
npm run build

# Run tests to ensure everything works
npm test
```

### 2. Configure Environment Variables

Choose one of the following approaches:

#### Option A: Use Environment-Specific Configuration
```bash
# Development (default)
export NODE_ENV=development
export AWS_REGION=us-east-1
export BUCKET_NAME=my-dev-bucket

# Staging
export NODE_ENV=staging
export AWS_REGION=us-east-1
export BUCKET_NAME=my-staging-bucket

# Production
export NODE_ENV=production
export AWS_REGION=us-west-2
export BUCKET_NAME=my-prod-bucket
```

#### Option B: Use Custom Configuration
```bash
export USE_CUSTOM_CONFIG=true
export BUCKET_NAME=my-custom-bucket
export AWS_REGION=us-east-1
export ENABLE_VERSIONING=true
export ENABLE_ENCRYPTION=true
export FORCE_DESTROY=false
export RESTRICTED_PREFIX=app-data/
export ALLOWED_ACTIONS=s3:GetObject,s3:PutObject
```

### 3. Synthesize Terraform Configuration

```bash
# Generate Terraform configuration
npm run synth
```

This creates the Terraform configuration in `cdktf.out/stacks/s3-stack-{environment}/`.

### 4. Review Generated Configuration

```bash
# Navigate to the generated stack directory
cd cdktf.out/stacks/s3-stack-development  # or your environment

# Review the generated files
ls -la
cat main.tf  # Review the main configuration
```

### 5. Initialize Terraform

```bash
# Initialize Terraform (downloads providers)
terraform init
```

### 6. Plan the Deployment

```bash
# Create and review the execution plan
terraform plan

# Save the plan to a file (optional)
terraform plan -out=tfplan
```

Review the plan carefully to ensure:
- Bucket name is correct
- Region is correct
- Versioning and encryption are enabled
- IAM policy has correct permissions and restrictions

### 7. Apply the Configuration

```bash
# Apply the configuration
terraform apply

# Or apply from saved plan
terraform apply tfplan
```

Type `yes` when prompted to confirm the deployment.

### 8. Verify Deployment

```bash
# Check the outputs
terraform output

# Verify bucket exists
aws s3 ls | grep your-bucket-name

# Check bucket versioning
aws s3api get-bucket-versioning --bucket your-bucket-name

# Check bucket encryption
aws s3api get-bucket-encryption --bucket your-bucket-name

# Test bucket access (should work)
echo "test content" | aws s3 cp - s3://your-bucket-name/app-data/test.txt

# Test restricted access (should fail)
echo "test content" | aws s3 cp - s3://your-bucket-name/restricted/test.txt
```

## Environment-Specific Deployments

### Development Environment

```bash
NODE_ENV=development npm run synth
cd cdktf.out/stacks/s3-stack-development
terraform init
terraform plan
terraform apply
```

**Features:**
- `forceDestroy` enabled for easy cleanup
- Development-specific tags
- Relaxed security for testing

### Staging Environment

```bash
NODE_ENV=staging npm run synth
cd cdktf.out/stacks/s3-stack-staging
terraform init
terraform plan
terraform apply
```

**Features:**
- Balanced security settings
- Staging-specific prefix (`staging-data/`)
- Moderate security controls

### Production Environment

```bash
NODE_ENV=production npm run synth
cd cdktf.out/stacks/s3-stack-production
terraform init
terraform plan
terraform apply
```

**Features:**
- Maximum security settings
- KMS encryption (if configured)
- Compliance-ready configuration
- Prevents accidental deletion

## Multi-Region Deployment

To deploy to multiple regions:

```bash
# Deploy to multiple regions
for region in us-east-1 us-west-2 eu-west-1; do
  echo "Deploying to $region..."
  AWS_REGION=$region BUCKET_NAME=my-app-$region npm run synth
  
  cd cdktf.out/stacks/s3-stack-development
  terraform init
  terraform plan
  terraform apply -auto-approve
  cd ../../..
done
```

## State Management

### Local State (Default)
Terraform state is stored locally in `terraform.tfstate`. This is suitable for:
- Development environments
- Single-user deployments
- Testing and experimentation

### Remote State (Recommended for Production)

For production deployments, use remote state:

```bash
# Create S3 bucket for state (one-time setup)
aws s3 mb s3://my-terraform-state-bucket

# Configure backend in the generated main.tf
cat >> main.tf << EOF
terraform {
  backend "s3" {
    bucket = "my-terraform-state-bucket"
    key    = "s3-stack/terraform.tfstate"
    region = "us-east-1"
  }
}
EOF

# Initialize with remote backend
terraform init
```

## Cleanup and Destruction

### Development Environment
```bash
cd cdktf.out/stacks/s3-stack-development
terraform destroy
```

### Production Environment
```bash
# Production requires extra confirmation
cd cdktf.out/stacks/s3-stack-production

# First, empty the bucket if it contains objects
aws s3 rm s3://your-bucket-name --recursive

# Then destroy the infrastructure
terraform destroy
```

### Force Cleanup (Development Only)
```bash
# If bucket has objects and forceDestroy is enabled
terraform destroy -auto-approve
```

## Troubleshooting

### Common Issues

#### 1. Bucket Name Already Exists
```
Error: BucketAlreadyExists: The requested bucket name is not available
```

**Solution:**
```bash
# Use a unique bucket name
BUCKET_NAME=my-app-$(date +%s) npm run synth
```

#### 2. Insufficient Permissions
```
Error: AccessDenied: User is not authorized to perform: s3:CreateBucket
```

**Solution:**
- Verify AWS credentials: `aws sts get-caller-identity`
- Check IAM permissions
- Ensure correct AWS profile is selected

#### 3. Region Mismatch
```
Error: The bucket you are attempting to access must be addressed using the specified endpoint
```

**Solution:**
```bash
# Ensure AWS_REGION matches the bucket region
export AWS_REGION=us-east-1
aws configure set region us-east-1
```

#### 4. State Lock Issues
```
Error: Error locking state: Error acquiring the state lock
```

**Solution:**
```bash
# Force unlock (use with caution)
terraform force-unlock LOCK_ID
```

### Debug Mode

Enable debug logging for troubleshooting:

```bash
# Terraform debug
export TF_LOG=DEBUG
terraform plan

# AWS CLI debug
aws s3 ls --debug

# CDKTF debug
DEBUG=* npm run synth
```

## Security Considerations

### Production Checklist

- [ ] Use KMS encryption for sensitive data
- [ ] Enable CloudTrail logging
- [ ] Configure bucket notifications
- [ ] Set up monitoring and alerting
- [ ] Review IAM policies regularly
- [ ] Enable MFA for destructive operations
- [ ] Use least-privilege access
- [ ] Regular security audits

### Compliance Features

The configuration supports various compliance requirements:

- **SOC 2**: Encryption at rest, access logging
- **HIPAA**: KMS encryption, audit trails
- **PCI DSS**: Network restrictions, encryption
- **GDPR**: Data residency controls, encryption

## Monitoring and Maintenance

### CloudWatch Metrics

Monitor your S3 bucket with CloudWatch:

```bash
# Get bucket metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/S3 \
  --metric-name BucketSizeBytes \
  --dimensions Name=BucketName,Value=your-bucket-name \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-02T00:00:00Z \
  --period 86400 \
  --statistics Average
```

### Cost Monitoring

Track S3 costs:

```bash
# Get cost and usage data
aws ce get-cost-and-usage \
  --time-period Start=2024-01-01,End=2024-01-31 \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --group-by Type=DIMENSION,Key=SERVICE
```

### Regular Maintenance

1. **Review access logs** monthly
2. **Update IAM policies** as needed
3. **Monitor costs** and usage patterns
4. **Test backup and recovery** procedures
5. **Update Terraform** and provider versions
6. **Review security configurations** quarterly

## Support

For issues and questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review the [main README](README.md)
3. Check CDKTF documentation
4. Review AWS S3 documentation
5. Open an issue in the project repository