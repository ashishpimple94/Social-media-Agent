output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "free_tier_mode" {
  description = "Whether the deployment is in 100% Free Tier mode ($0/month)"
  value       = var.enable_free_tier_ec2
}

output "free_tier_server_public_ip" {
  description = "Public IP of the Free Tier EC2 Server (Point your browser here!)"
  value       = var.enable_free_tier_ec2 ? aws_eip.free_tier[0].public_ip : "N/A"
}

output "free_tier_frontend_url" {
  description = "Next.js Frontend URL on Free Tier Server"
  value       = var.enable_free_tier_ec2 ? "http://${aws_eip.free_tier[0].public_ip}:3000" : "N/A"
}

output "free_tier_api_docs_url" {
  description = "FastAPI Swagger Docs URL on Free Tier Server"
  value       = var.enable_free_tier_ec2 ? "http://${aws_eip.free_tier[0].public_ip}:8000/docs" : "N/A"
}

output "alb_dns_name" {
  description = "Public Application Load Balancer DNS Name (Production ECS Mode)"
  value       = try(aws_lb.main[0].dns_name, "N/A (Disabled in Free Tier to save $18/mo)")
}

output "cloudfront_domain_name" {
  description = "CloudFront CDN Domain Name for high-speed image delivery (1TB Free/Month)"
  value       = try(aws_cloudfront_distribution.cdn[0].domain_name, "N/A (CloudFront disabled for new unverified accounts)")
}

output "cloudfront_distribution_id" {
  description = "CloudFront Distribution ID (used for CI/CD cache invalidation)"
  value       = try(aws_cloudfront_distribution.cdn[0].id, "N/A")
}

output "s3_assets_bucket_name" {
  description = "S3 bucket storing 8K generated images (5GB Free/Month)"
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
  value       = try(aws_db_instance.postgres[0].endpoint, "N/A (PostgreSQL running inside Docker on Free Tier EC2)")
}

output "elasticache_redis_endpoint" {
  description = "ElastiCache Redis primary endpoint"
  value       = try(aws_elasticache_replication_group.redis[0].primary_endpoint_address, "N/A (Redis running inside Docker on Free Tier EC2)")
}

output "ecs_cluster_name" {
  description = "Amazon ECS Cluster Name"
  value       = try(aws_ecs_cluster.main[0].name, "N/A (Fargate cluster disabled in Free Tier)")
}
