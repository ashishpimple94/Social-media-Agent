output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "alb_dns_name" {
  description = "Public Application Load Balancer DNS Name"
  value       = aws_lb.main.dns_name
}

output "cloudfront_domain_name" {
  description = "CloudFront CDN Domain Name for high-speed image delivery"
  value       = aws_cloudfront_distribution.cdn.domain_name
}

output "cloudfront_distribution_id" {
  description = "CloudFront Distribution ID (used for CI/CD cache invalidation)"
  value       = aws_cloudfront_distribution.cdn.id
}

output "s3_assets_bucket_name" {
  description = "S3 bucket storing 8K generated images and creative assets"
  value       = aws_s3_bucket.assets.id
}

output "ecr_backend_repository_url" {
  description = "Amazon ECR Repository URL for FastAPI backend & Worker"
  value       = aws_ecr_repository.backend.repository_url
}

output "ecr_frontend_repository_url" {
  description = "Amazon ECR Repository URL for Next.js 15 frontend"
  value       = aws_ecr_repository.frontend.repository_url
}

output "rds_postgres_endpoint" {
  description = "RDS PostgreSQL connection endpoint"
  value       = aws_db_instance.postgres.endpoint
}

output "elasticache_redis_endpoint" {
  description = "ElastiCache Redis primary endpoint"
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}

output "ecs_cluster_name" {
  description = "Amazon ECS Cluster Name"
  value       = aws_ecs_cluster.main.name
}
