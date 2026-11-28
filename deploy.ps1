<#
.SYNOPSIS
    PostPulse AI - Native Windows PowerShell AWS Deployment Orchestrator
.DESCRIPTION
    Equivalent to the Makefile targets for Windows environments without GNU Make.
    Executes Terraform, Docker Builds, Amazon ECR Pushes, and ECS Deployments.
.PARAMETER Step
    Which deployment step to execute: 'All', 'Terraform', 'Build', 'Push', 'Deploy', 'Status', 'Destroy'
.PARAMETER Environment
    Target environment: 'production' or 'staging' (default: production)
.PARAMETER Region
    Target AWS region (default: us-east-1)
.PARAMETER FreeTier
    Deploy 100% AWS Free Tier single-instance mode ($0/mo bill guaranteed)
.EXAMPLE
    .\deploy.ps1 -Step Terraform -FreeTier
    .\deploy.ps1 -Step All
#>

param (
    [ValidateSet("All", "Terraform", "Build", "Push", "Deploy", "Status", "Destroy")]
    [string]$Step = "All",

    [string]$Environment = "production",
    [string]$Region = "ap-south-1",

    [switch]$FreeTier
)

$ErrorActionPreference = "Stop"

function Write-Header {
    param([string]$Message)
    Write-Host ""
    Write-Host "======================================================================" -ForegroundColor Cyan
    Write-Host "  $Message" -ForegroundColor Cyan
    Write-Host "======================================================================" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "[OK] $Message" -ForegroundColor Green
}

function Write-Info {
    param([string]$Message)
    Write-Host "[*] $Message" -ForegroundColor Yellow
}

function Write-ErrorMsg {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# 1. Check Prerequisites
Write-Header "CHECKING AWS AND DOCKER PREREQUISITES"

# Auto-detect AWS CLI and add to PATH if installed in standard location
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
    if (Test-Path "C:\Program Files\Amazon\AWSCLIV2\aws.exe") {
        $env:Path = "C:\Program Files\Amazon\AWSCLIV2;" + $env:Path
    }
}

# Auto-detect Terraform in local bin, winget packages, or Program Files
if (-not (Get-Command terraform -ErrorAction SilentlyContinue)) {
    $searchRoots = @(
        "$env:LOCALAPPDATA\Microsoft\WinGet\Packages",
        "C:\Program Files\Terraform",
        "$PSScriptRoot\bin"
    )
    foreach ($root in $searchRoots) {
        if (Test-Path $root) {
            $tfExe = Get-ChildItem -Path $root -Filter "terraform.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($tfExe) {
                $env:Path = $tfExe.DirectoryName + ";" + $env:Path
                break
            }
        }
    }
}

# Verify AWS CLI authentication
try {
    $callerJson = aws sts get-caller-identity --output json 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $callerJson) {
        throw "AWS not authenticated"
    }
    $caller = $callerJson | ConvertFrom-Json
    $AccountId = $caller.Account
    Write-Success "Authenticated with AWS Account: $AccountId (Role/User: $($caller.Arn))"
} catch {
    Write-ErrorMsg "AWS CLI is not configured or credentials have expired."
    Write-Host "    Please run 'aws configure' with your AWS Access Key and Secret." -ForegroundColor Yellow
    exit 1
}

# Check Docker (only required if building/pushing containers or Step All)
if ($Step -eq "All" -or $Step -eq "Build" -or $Step -eq "Push") {
    try {
        docker info > $null 2>&1
        Write-Success "Docker daemon is running."
    } catch {
        Write-ErrorMsg "Docker Desktop is not running. Please start Docker Desktop first."
        exit 1
    }
}

$EcrRegistry = "$AccountId.dkr.ecr.$Region.amazonaws.com"
$BackendRepo = "postpulse-backend"
$FrontendRepo = "postpulse-frontend"
$ClusterName = "postpulse-$Environment-cluster"

# STEP 1: TERRAFORM
if ($Step -eq "All" -or $Step -eq "Terraform") {
    Write-Header "STEP 1: TERRAFORM INFRASTRUCTURE PROVISIONING"

    if (-not (Get-Command terraform -ErrorAction SilentlyContinue)) {
        Write-ErrorMsg "Terraform CLI not found in PATH."
        Write-Host "    Install via: winget install Hashicorp.Terraform" -ForegroundColor Yellow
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
        $distQuery = "DistributionList.Items[?contains(Comment, 'postpulse')].Id"
        $DistId = aws cloudfront list-distributions --query $distQuery --output text --region $Region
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
    $svcQuery = "services[*].{Service:serviceName,Status:status,Desired:desiredCount,Running:runningCount}"
    aws ecs describe-services --cluster $ClusterName --services "postpulse-$Environment-api" "postpulse-$Environment-worker" "postpulse-$Environment-frontend" --query $svcQuery --output table --region $Region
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
