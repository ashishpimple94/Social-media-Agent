variable "aws_region" {
  description = "AWS deployment region (Default: ap-south-1 Mumbai, India)"
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "Project name identifier"
  type        = string
  default     = "postpulse"
}

variable "environment" {
  description = "Environment identifier (staging, production, free-tier)"
  type        = string
  default     = "production"
}

# --- Free Tier vs Production Switches ---
variable "enable_free_tier_mode" {
  description = "Set to true to enforce 100% AWS Free Tier compliance ($0/month bill)"
  type        = bool
  default     = false
}

variable "enable_ecs_cluster" {
  description = "Deploy Amazon ECS Fargate cluster & ALB (disable for single-instance Free Tier)"
  type        = bool
  default     = true
}

variable "enable_managed_rds" {
  description = "Deploy Amazon RDS PostgreSQL instance (disable if running Postgres in Docker on EC2)"
  type        = bool
  default     = true
}

variable "enable_managed_redis" {
  description = "Deploy Amazon ElastiCache Redis replication group (disable if running Redis in Docker on EC2)"
  type        = bool
  default     = true
}

variable "enable_cloudfront" {
  description = "Enable CloudFront CDN distribution (requires verified AWS account with CloudFront enabled)"
  type        = bool
  default     = false
}

# --- Network Configuration ---
variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

# --- Database & Cache Configuration ---
variable "db_name" {
  description = "PostgreSQL Database name"
  type        = string
  default     = "imagegen"
}

variable "db_username" {
  description = "PostgreSQL Master Username"
  type        = string
  default     = "postpulse_admin"
}

variable "db_instance_class" {
  description = "RDS instance class (db.t3.micro for 100% Free Tier, db.t4g.medium for Production)"
  type        = string
  default     = "db.t3.micro"
}

variable "redis_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.t4g.small"
}

# --- Compute Specs ---
variable "api_cpu" {
  description = "Fargate CPU units for API (1024 = 1 vCPU)"
  type        = number
  default     = 1024
}

variable "api_memory" {
  description = "Fargate Memory (MB) for API (2048 = 2GB)"
  type        = number
  default     = 2048
}

variable "frontend_cpu" {
  description = "Fargate CPU units for Next.js frontend"
  type        = number
  default     = 1024
}

variable "frontend_memory" {
  description = "Fargate Memory (MB) for Next.js frontend"
  type        = number
  default     = 2048
}

variable "worker_cpu" {
  description = "Fargate CPU units for ARQ Worker"
  type        = number
  default     = 2048
}

variable "worker_memory" {
  description = "Fargate Memory (MB) for ARQ Worker"
  type        = number
  default     = 4096
}

variable "api_desired_count" {
  description = "Desired running container tasks for API"
  type        = number
  default     = 2
}

variable "frontend_desired_count" {
  description = "Desired running container tasks for Frontend"
  type        = number
  default     = 2
}

variable "worker_desired_count" {
  description = "Desired running container tasks for ARQ Worker"
  type        = number
  default     = 2
}

variable "domain_name" {
  description = "Custom domain name (optional, e.g. postpulse.ai)"
  type        = string
  default     = ""
}
