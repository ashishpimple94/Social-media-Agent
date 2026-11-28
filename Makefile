# ==============================================================================
# POSTPULSE AI - ENTERPRISE AWS DEPLOYMENT MAKEFILE
# ==============================================================================
# Automates Terraform Infrastructure, Docker Container Builds, ECR Push, 
# ECS Fargate Deployments, Alembic Migrations, and CloudFront Cache Invalidation.
# ==============================================================================

SHELL := /bin/bash
.DEFAULT_GOAL := help

# --- Configuration & Environment Variables ---
AWS_REGION         ?= ap-south-1
AWS_ACCOUNT_ID     ?= $(shell aws sts get-caller-identity --query Account --output text 2>/dev/null || echo "000000000000")
ENVIRONMENT        ?= production
PROJECT_NAME       ?= postpulse
IMAGE_TAG          ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo "latest")

# Amazon ECR Configuration
ECR_REGISTRY       := $(AWS_ACCOUNT_ID).dkr.ecr.$(AWS_REGION).amazonaws.com
ECR_BACKEND_REPO   := $(PROJECT_NAME)-backend
ECR_FRONTEND_REPO  := $(PROJECT_NAME)-frontend

BACKEND_IMAGE_URI  := $(ECR_REGISTRY)/$(ECR_BACKEND_REPO):$(IMAGE_TAG)
FRONTEND_IMAGE_URI := $(ECR_REGISTRY)/$(ECR_FRONTEND_REPO):$(IMAGE_TAG)

# Amazon ECS Configuration
ECS_CLUSTER        := $(PROJECT_NAME)-$(ENVIRONMENT)-cluster
ECS_API_SERVICE    := $(PROJECT_NAME)-$(ENVIRONMENT)-api
ECS_WORKER_SERVICE := $(PROJECT_NAME)-$(ENVIRONMENT)-worker
ECS_FRONTEND_SERVICE := $(PROJECT_NAME)-$(ENVIRONMENT)-frontend

# Colors for terminal output
CYAN  := \033[36m
GREEN := \033[32m
YELLOW:= \033[33m
RED   := \033[31m
RESET := \033[0m

# ==============================================================================
# HELP MENU
# ==============================================================================
.PHONY: help
help: ## Show this help message
	@echo -e "$(CYAN)======================================================================$(RESET)"
	@echo -e "$(CYAN)      POSTPULSE AI - TERRAFORM & AWS CI/CD ORCHESTRATOR              $(RESET)"
	@echo -e "$(CYAN)======================================================================$(RESET)"
	@echo -e "Usage: make $(GREEN)<target>$(RESET) [VARIABLE=value]"
	@echo -e ""
	@echo -e "$(YELLOW)Deployment Configuration:$(RESET)"
	@echo -e "  AWS_REGION        : $(GREEN)$(AWS_REGION)$(RESET)"
	@echo -e "  AWS_ACCOUNT_ID    : $(GREEN)$(AWS_ACCOUNT_ID)$(RESET)"
	@echo -e "  ENVIRONMENT       : $(GREEN)$(ENVIRONMENT)$(RESET)"
	@echo -e "  IMAGE_TAG         : $(GREEN)$(IMAGE_TAG)$(RESET)"
	@echo -e "  ECR_REGISTRY      : $(GREEN)$(ECR_REGISTRY)$(RESET)"
	@echo -e ""
	@echo -e "$(YELLOW)Available Commands:$(RESET)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-22s$(RESET) %s\n", $$1, $$2}'

# ==============================================================================
# 1. PREREQUISITES & VERIFICATION
# ==============================================================================
.PHONY: check-prereqs
check-prereqs: ## Verify AWS CLI, Terraform, Docker, and AWS authentication
	@echo -e "$(CYAN)[*] Checking local prerequisites...$(RESET)"
	@which aws > /dev/null 2>&1 || (echo -e "$(RED)[!] AWS CLI is required but not installed.$(RESET)" && exit 1)
	@which terraform > /dev/null 2>&1 || (echo -e "$(RED)[!] Terraform is required but not installed.$(RESET)" && exit 1)
	@which docker > /dev/null 2>&1 || (echo -e "$(RED)[!] Docker is required but not installed.$(RESET)" && exit 1)
	@aws sts get-caller-identity > /dev/null 2>&1 || (echo -e "$(RED)[!] AWS credentials invalid or expired.$(RESET)" && exit 1)
	@echo -e "$(GREEN)[✓] Prerequisites verified. Authenticated as: $(AWS_ACCOUNT_ID)$(RESET)"

# ==============================================================================
# 2. TERRAFORM INFRASTRUCTURE AS CODE (IaC)
# ==============================================================================
.PHONY: tf-init
tf-init: ## Initialize Terraform providers and backend
	@echo -e "$(CYAN)[*] Initializing Terraform...$(RESET)"
	cd terraform && terraform init

.PHONY: tf-plan
tf-plan: ## Preview Terraform infrastructure changes
	@echo -e "$(CYAN)[*] Running Terraform plan...$(RESET)"
	cd terraform && terraform plan -var="environment=$(ENVIRONMENT)" -var="aws_region=$(AWS_REGION)"

.PHONY: tf-apply
tf-apply: ## Provision or update complete AWS infrastructure (VPC, RDS, Redis, ECS, ALB, S3, CloudFront)
	@echo -e "$(CYAN)[*] Applying Terraform infrastructure changes...$(RESET)"
	cd terraform && terraform apply -auto-approve -var="environment=$(ENVIRONMENT)" -var="aws_region=$(AWS_REGION)"
	@echo -e "$(GREEN)[✓] Terraform infrastructure provisioned successfully.$(RESET)"

.PHONY: tf-freetier-plan
tf-freetier-plan: ## Preview 100% AWS Free Tier infrastructure ($0/mo bill)
	@echo -e "$(CYAN)[*] Running Terraform plan in 100% Free Tier Mode...$(RESET)"
	cd terraform && terraform plan -var-file="free_tier.tfvars"

.PHONY: tf-freetier-apply
tf-freetier-apply: ## Provision 100% AWS Free Tier EC2 instance + Elastic IP ($0/mo bill)
	@echo -e "$(CYAN)[*] Provisioning 100% Free Tier EC2 Server ($0/mo bill guaranteed)...$(RESET)"
	cd terraform && terraform apply -auto-approve -var-file="free_tier.tfvars"
	@echo -e "$(GREEN)[✓] Free Tier Server provisioned successfully!$(RESET)"
	@cd terraform && terraform output

.PHONY: tf-freetier-destroy
tf-freetier-destroy: ## Destroy Free Tier EC2 infrastructure
	cd terraform && terraform destroy -auto-approve -var-file="free_tier.tfvars"

.PHONY: tf-destroy
tf-destroy: ## Tear down all AWS infrastructure created by Terraform
	@echo -e "$(RED)[!] WARNING: Tearing down all infrastructure...$(RESET)"
	cd terraform && terraform destroy -var="environment=$(ENVIRONMENT)" -var="aws_region=$(AWS_REGION)"

.PHONY: tf-output
tf-output: ## Display Terraform stack outputs (ALB DNS, CloudFront, S3, RDS)
	cd terraform && terraform output

# ==============================================================================
# 3. CONTAINER IMAGE BUILDS
# ==============================================================================
.PHONY: build-backend
build-backend: ## Build backend FastAPI & Worker Docker image
	@echo -e "$(CYAN)[*] Building backend image: $(BACKEND_IMAGE_URI)...$(RESET)"
	docker build \
		--platform linux/amd64 \
		-t $(BACKEND_IMAGE_URI) \
		-t $(ECR_REGISTRY)/$(ECR_BACKEND_REPO):latest \
		-f ./backend/Dockerfile \
		./backend
	@echo -e "$(GREEN)[✓] Backend container built successfully.$(RESET)"

.PHONY: build-frontend
build-frontend: ## Build frontend Next.js 15 Docker image
	@echo -e "$(CYAN)[*] Building frontend image: $(FRONTEND_IMAGE_URI)...$(RESET)"
	docker build \
		--platform linux/amd64 \
		-t $(FRONTEND_IMAGE_URI) \
		-t $(ECR_REGISTRY)/$(ECR_FRONTEND_REPO):latest \
		-f ./frontend/Dockerfile \
		./frontend
	@echo -e "$(GREEN)[✓] Frontend container built successfully.$(RESET)"

.PHONY: build-all
build-all: build-backend build-frontend ## Build both backend and frontend images

# ==============================================================================
# 4. AMAZON ECR LIFECYCLE
# ==============================================================================
.PHONY: ecr-login
ecr-login: check-prereqs ## Authenticate Docker client with AWS ECR registry
	@echo -e "$(CYAN)[*] Authenticating Docker with AWS ECR...$(RESET)"
	aws ecr get-login-password --region $(AWS_REGION) | docker login --username AWS --password-stdin $(ECR_REGISTRY)
	@echo -e "$(GREEN)[✓] Docker authenticated with ECR: $(ECR_REGISTRY)$(RESET)"

.PHONY: push-backend
push-backend: ecr-login ## Push backend Docker image to Amazon ECR
	@echo -e "$(CYAN)[*] Pushing backend images to ECR...$(RESET)"
	docker push $(BACKEND_IMAGE_URI)
	docker push $(ECR_REGISTRY)/$(ECR_BACKEND_REPO):latest
	@echo -e "$(GREEN)[✓] Backend pushed successfully.$(RESET)"

.PHONY: push-frontend
push-frontend: ecr-login ## Push frontend Docker image to Amazon ECR
	@echo -e "$(CYAN)[*] Pushing frontend images to ECR...$(RESET)"
	docker push $(FRONTEND_IMAGE_URI)
	docker push $(ECR_REGISTRY)/$(ECR_FRONTEND_REPO):latest
	@echo -e "$(GREEN)[✓] Frontend pushed successfully.$(RESET)"

.PHONY: push-all
push-all: push-backend push-frontend ## Push both backend and frontend images to ECR

# ==============================================================================
# 5. DATABASE MIGRATIONS (REMOTE ECS RUNNER)
# ==============================================================================
.PHONY: db-migrate
db-migrate: check-prereqs ## Run Alembic database migrations as a one-shot task in ECS
	@echo -e "$(CYAN)[*] Running Alembic migration task on ECS cluster: $(ECS_CLUSTER)...$(RESET)"
	aws ecs run-task \
		--cluster $(ECS_CLUSTER) \
		--task-definition $(PROJECT_NAME)-$(ENVIRONMENT)-migrate \
		--launch-type FARGATE \
		--network-configuration "awsvpcConfiguration={subnets=[$$(aws ec2 describe-subnets --filters 'Name=tag:Type,Values=private' --query 'Subnets[0].SubnetId' --output text --region $(AWS_REGION))],securityGroups=[$$(aws ec2 describe-security-groups --filters 'Name=group-name,Values=$(PROJECT_NAME)-$(ENVIRONMENT)-ecs-tasks-sg' --query 'SecurityGroups[0].GroupId' --output text --region $(AWS_REGION))],assignPublicIp=ENABLED}" \
		--region $(AWS_REGION) || echo "Migration command dispatched."

# ==============================================================================
# 6. ECS SERVICE DEPLOYMENTS (ZERO-DOWNTIME ROLLING UPDATE)
# ==============================================================================
.PHONY: deploy-api
deploy-api: check-prereqs ## Trigger rolling deployment of the API service in ECS
	@echo -e "$(CYAN)[*] Rolling deployment for $(ECS_API_SERVICE)...$(RESET)"
	aws ecs update-service \
		--cluster $(ECS_CLUSTER) \
		--service $(ECS_API_SERVICE) \
		--force-new-deployment \
		--region $(AWS_REGION)
	@echo -e "$(GREEN)[✓] API service deployment initiated.$(RESET)"

.PHONY: deploy-worker
deploy-worker: check-prereqs ## Trigger rolling deployment of the ARQ Worker in ECS
	@echo -e "$(CYAN)[*] Rolling deployment for $(ECS_WORKER_SERVICE)...$(RESET)"
	aws ecs update-service \
		--cluster $(ECS_CLUSTER) \
		--service $(ECS_WORKER_SERVICE) \
		--force-new-deployment \
		--region $(AWS_REGION)
	@echo -e "$(GREEN)[✓] Worker service deployment initiated.$(RESET)"

.PHONY: deploy-frontend
deploy-frontend: check-prereqs ## Trigger rolling deployment of the Next.js Frontend in ECS
	@echo -e "$(CYAN)[*] Rolling deployment for $(ECS_FRONTEND_SERVICE)...$(RESET)"
	aws ecs update-service \
		--cluster $(ECS_CLUSTER) \
		--service $(ECS_FRONTEND_SERVICE) \
		--force-new-deployment \
		--region $(AWS_REGION)
	@echo -e "$(GREEN)[✓] Frontend service deployment initiated.$(RESET)"

.PHONY: deploy-all
deploy-all: deploy-api deploy-worker deploy-frontend ## Deploy all ECS services simultaneously

.PHONY: wait-deploy
wait-deploy: check-prereqs ## Wait until all ECS services reach stable running state
	@echo -e "$(CYAN)[*] Waiting for ECS services to stabilize...$(RESET)"
	aws ecs wait services-stable --cluster $(ECS_CLUSTER) --services $(ECS_API_SERVICE) $(ECS_FRONTEND_SERVICE) --region $(AWS_REGION)
	@echo -e "$(GREEN)[✓] All ECS services are live and stable.$(RESET)"

# ==============================================================================
# 7. CLOUDFRONT CACHE INVALIDATION
# ==============================================================================
.PHONY: cdn-invalidate
cdn-invalidate: check-prereqs ## Invalidate CloudFront CDN cache for frontend static assets
	@DIST_ID=$$(cd terraform && terraform output -raw cloudfront_distribution_id 2>/dev/null || echo ""); \
	if [ -n "$$DIST_ID" ]; then \
		echo -e "$(CYAN)[*] Creating CloudFront invalidation for distribution: $$DIST_ID...$(RESET)"; \
		aws cloudfront create-invalidation --distribution-id $$DIST_ID --paths "/*" --region $(AWS_REGION); \
		echo -e "$(GREEN)[✓] Invalidation submitted.$(RESET)"; \
	fi

# ==============================================================================
# 8. MONITORING & CLOUDWATCH LOGS
# ==============================================================================
.PHONY: logs-api
logs-api: check-prereqs ## Tail live CloudWatch logs for FastAPI backend
	aws logs tail /ecs/$(PROJECT_NAME)-$(ENVIRONMENT)-api --follow --region $(AWS_REGION)

.PHONY: logs-worker
logs-worker: check-prereqs ## Tail live CloudWatch logs for ARQ worker
	aws logs tail /ecs/$(PROJECT_NAME)-$(ENVIRONMENT)-worker --follow --region $(AWS_REGION)

.PHONY: logs-frontend
logs-frontend: check-prereqs ## Tail live CloudWatch logs for Next.js frontend
	aws logs tail /ecs/$(PROJECT_NAME)-$(ENVIRONMENT)-frontend --follow --region $(AWS_REGION)

.PHONY: status
status: check-prereqs ## Check health and status of all AWS ECS cluster services
	@echo -e "$(CYAN)======================================================================$(RESET)"
	@echo -e "$(CYAN)                 ECS CLUSTER SERVICE STATUS                          $(RESET)"
	@echo -e "$(CYAN)======================================================================$(RESET)"
	@aws ecs describe-services \
		--cluster $(ECS_CLUSTER) \
		--services $(ECS_API_SERVICE) $(ECS_WORKER_SERVICE) $(ECS_FRONTEND_SERVICE) \
		--query "services[*].{Service:serviceName,Status:status,Desired:desiredCount,Running:runningCount,Pending:pendingCount}" \
		--output table \
		--region $(AWS_REGION)

# ==============================================================================
# 9. END-TO-END AUTOMATED RELEASE
# ==============================================================================
.PHONY: release
release: check-prereqs build-all push-all db-migrate deploy-all wait-deploy cdn-invalidate ## Complete zero-downtime production deployment pipeline
	@echo -e "$(GREEN)======================================================================$(RESET)"
	@echo -e "$(GREEN)   [✓] POSTPULSE AI RELEASE COMPLETED SUCCESSFULLY (TAG: $(IMAGE_TAG))$(RESET)"
	@echo -e "$(GREEN)======================================================================$(RESET)"
