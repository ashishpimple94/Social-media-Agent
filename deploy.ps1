<#
.SYNOPSIS
    PostPulse AI - Native Windows PowerShell AWS Deployment Orchestrator
.DESCRIPTION
    Equivalent to the Makefile targets for Windows environments without GNU Make.
    Executes Terraform, Docker Builds, Amazon ECR Pushes, and ECS Deployments.
.PARAMETER Step
    Which deployment step to execute: 'All', 'Terraform', 'Build', 'Push', 'Deploy', 'Status'
.PARAMETER Environment
    Target environment: 'production' or 'staging' (default: production)
.PARAMETER Region
    Target AWS region (default: us-east-1)
.EXAMPLE
    .\scripts\deploy.ps1 -Step All
    .\scripts\deploy.ps1 -Step Terraform
    .\scripts\deploy.ps1 -Step Build
#>

param (
    [ValidateSet("All", "Terraform", "Build", "Push", "Deploy", "Status", "Destroy")]
    [string]$Step = "All",

    [string]$Environment = "production",
    [string]$Region = "us-east-1",

    [switch]$FreeTier
)

$ErrorActionPreference = "Stop"

function Write-Header ($text) {
    Write-Host "`n======================================================================" -ForegroundColor Cyan
    Write-Host "  $text" -ForegroundColor Cyan
    Write-Host "======================================================================" -ForegroundColor Cyan
}

function Write-Success ($text) {
    Write-Host "[✓] $text" -ForegroundColor Green
}

function Write-Info ($text) {
    Write-Host "[*] $text" -ForegroundColor Yellow
}

# 1. Check Prerequisites
Write-Header "CHECKING AWS & DOCKER PREREQUISITES"

# Auto-detect AWS CLI and add to PATH if installed in standard location
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
    if (Test-Path "C:\Program Files\Amazon\AWSCLIV2\aws.exe") {
        $env:Path = "C:\Program Files\Amazon\AWSCLIV2;$env:Path"
    }
}

# Auto-detect Terraform in local bin or tools folder
if (-not (Get-Command terraform -ErrorAction SilentlyContinue)) {
    if (Test-Path "$PSScriptRoot\bin\terraform.exe") {
        $env:Path = "$PSScriptRoot\bin;$env:Path"
    }
}

try {
    $caller = aws sts get-caller-identity --output json | ConvertFrom-Json
    $AccountId = $caller.Account
    Write-Success "Authenticated with AWS Account: $AccountId (User/Role: $($caller.Arn))"
} catch {
    Write-Host "[!] AWS CLI is not configured or credentials have expired." -ForegroundColor Red
    Write-Host "    Please run 'aws configure' with your AWS Access Key & Secret." -ForegroundColor Red
    exit 1
}

# Check Docker
try {
    docker info > $null 2>&1
    Write-Success "Docker daemon is running."
} catch {
    Write-Host "[!] Docker Desktop is not running. Please start Docker Desktop first." -ForegroundColor Red
    exit 1
}

$EcrRegistry = "$AccountId.dkr.ecr.$Region.amazonaws.com"
$BackendRepo = "postpulse-backend"
$FrontendRepo = "postpulse-frontend"
$ClusterName = "postpulse-$Environment-cluster"

# STEP 1: TERRAFORM
if ($Step -eq "All" -or $Step -eq "Terraform") {
    Write-Header "STEP 1: TERRAFORM INFRASTRUCTURE PROVISIONING"

    if (-not (Get-Command terraform -ErrorAction SilentlyContinue)) {
        Write-Host "[!] Terraform CLI not found. Install via: winget install Hashicorp.Terraform" -ForegroundColor Red
        exit 1
    }

    Push-Location terraform
    try {
        Write-Info "Initializing Terraform..."
        terraform init

        if ($FreeTier) {
            Write-Info "Applying 100% AWS Free Tier single-instance configuration (free_tier.tfvars)..."
            terraform apply -auto-approve -var-file="free_tier.tfvars" -var="environment=$Environment" -var="aws_region=$Region"
            Write-Success "AWS Free Tier Single-Instance Infrastructure provisioned successfully."
            Write-Info "Server IP and Service Access URLs:"
            terraform output
        } else {
            Write-Info "Applying Terraform configuration for environment: $Environment..."
            terraform apply -auto-approve -var="environment=$Environment" -var="aws_region=$Region"
            Write-Success "AWS Infrastructure provisioned successfully."
        }
    } finally {
        Pop-Location
    }
}

# STEP 2: DOCKER CONTAINER BUILDS
if ($Step -eq "All" -or $Step -eq "Build") {
    Write-Header "STEP 2: BUILDING PRODUCTION DOCKER IMAGES"

    # Get short commit hash
    $ImageTag = try { (git rev-parse --short HEAD).Trim() } catch { "latest" }

    Write-Info "Building FastAPI Backend image (Tag: $ImageTag)..."
    docker build --platform linux/amd64 -t "$EcrRegistry/${BackendRepo}:$ImageTag" -t "$EcrRegistry/${BackendRepo}:latest" -f ./backend/Dockerfile ./backend
    Write-Success "Backend container built."

    Write-Info "Building Next.js 15 Frontend image (Tag: $ImageTag)..."
    docker build --platform linux/amd64 -t "$EcrRegistry/${FrontendRepo}:$ImageTag" -t "$EcrRegistry/${FrontendRepo}:latest" -f ./frontend/Dockerfile ./frontend
    Write-Success "Frontend container built."
}

# STEP 3: ECR AUTHENTICATION & PUSH
if ($Step -eq "All" -or $Step -eq "Push") {
    Write-Header "STEP 3: PUSHING CONTAINERS TO AMAZON ECR"

    $ImageTag = try { (git rev-parse --short HEAD).Trim() } catch { "latest" }

    Write-Info "Logging into Amazon ECR: $EcrRegistry..."
    aws ecr get-login-password --region $Region | docker login --username AWS --password-stdin $EcrRegistry

    Write-Info "Pushing Backend images..."
    docker push "$EcrRegistry/${BackendRepo}:$ImageTag"
    docker push "$EcrRegistry/${BackendRepo}:latest"

    Write-Info "Pushing Frontend images..."
    docker push "$EcrRegistry/${FrontendRepo}:$ImageTag"
    docker push "$EcrRegistry/${FrontendRepo}:latest"
    Write-Success "All images pushed to Amazon ECR."
}

# STEP 4: ECS ZERO-DOWNTIME ROLLING DEPLOYMENT
if ($Step -eq "All" -or $Step -eq "Deploy") {
    Write-Header "STEP 4: ROLLING DEPLOYMENT TO AMAZON ECS FARGATE"

    $ApiService = "postpulse-$Environment-api"
    $WorkerService = "postpulse-$Environment-worker"
    $FrontendService = "postpulse-$Environment-frontend"

    Write-Info "Triggering rolling update for API service ($ApiService)..."
    aws ecs update-service --cluster $ClusterName --service $ApiService --force-new-deployment --region $Region > $null

    Write-Info "Triggering rolling update for Worker service ($WorkerService)..."
    aws ecs update-service --cluster $ClusterName --service $WorkerService --force-new-deployment --region $Region > $null

    Write-Info "Triggering rolling update for Frontend service ($FrontendService)..."
    aws ecs update-service --cluster $ClusterName --service $FrontendService --force-new-deployment --region $Region > $null

    Write-Info "Waiting for ECS services to reach stable steady state..."
    aws ecs wait services-stable --cluster $ClusterName --services $ApiService $FrontendService --region $Region
    Write-Success "All ECS services are running in steady state."

    # CloudFront Invalidation
    try {
        $DistId = aws cloudfront list-distributions --query "DistributionList.Items[?Comment!=null && contains(Comment, 'postpulse')].Id" --output text --region $Region
        if ($DistId -and $DistId -ne "None") {
            Write-Info "Invalidating CloudFront CDN cache ($DistId)..."
            aws cloudfront create-invalidation --distribution-id $DistId --paths "/*" --region $Region > $null
            Write-Success "CloudFront cache invalidated."
        }
    } catch {
        Write-Info "CloudFront invalidation skipped."
    }
}

# STATUS
if ($Step -eq "Status") {
    Write-Header "ECS CLUSTER SERVICE STATUS"
    aws ecs describe-services --cluster $ClusterName --services "postpulse-$Environment-api" "postpulse-$Environment-worker" "postpulse-$Environment-frontend" --query "services[*].{Service:serviceName,Status:status,Desired:desiredCount,Running:runningCount,Pending:pendingCount}" --output table --region $Region
}

# DESTROY
if ($Step -eq "Destroy") {
    Write-Header "DESTROYING AWS INFRASTRUCTURE"
    Push-Location terraform
    try {
        if ($FreeTier) {
            Write-Info "Destroying AWS Free Tier configuration..."
            terraform destroy -auto-approve -var-file="free_tier.tfvars" -var="environment=$Environment" -var="aws_region=$Region"
        } else {
            Write-Info "Destroying AWS infrastructure..."
            terraform destroy -auto-approve -var="environment=$Environment" -var="aws_region=$Region"
        }
        Write-Success "AWS Infrastructure destroyed."
    } finally {
        Pop-Location
    }
}

Write-Header "DEPLOYMENT OPERATION COMPLETED SUCCESSFULLY"
