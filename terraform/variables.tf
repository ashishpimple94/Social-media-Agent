variable "aws_region" {
  description = "AWS deployment region"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name identifier"
  type        = string
  default     = "postpulse"
}

variable "environment" {
  description = "Environment identifier (staging, production)"
  type        = string
  default     = "production"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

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
  description = "RDS instance class"
  type        = string
  default     = "db.t4g.medium"
}

variable "redis_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.t4g.small"
}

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
