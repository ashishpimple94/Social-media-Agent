# ==============================================================================
# AMAZON ELASTICACHE REDIS (QUEUE & IN-MEMORY CACHE)
# ==============================================================================

resource "aws_elasticache_subnet_group" "main" {
  name        = "${locals.name_prefix}-redis-subnet-group"
  description = "Subnet group for Redis cluster"
  subnet_ids  = aws_subnet.database[*].id

  tags = {
    Name = "${locals.name_prefix}-redis-subnet-group"
  }
}

resource "aws_elasticache_parameter_group" "redis" {
  name   = "${locals.name_prefix}-redis-params"
  family = "redis7"

  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "${locals.name_prefix}-redis"
  description          = "Redis cluster for PostPulse background queue & cache"
  engine               = "redis"
  engine_version       = "7.0"
  node_type            = var.redis_node_type
  num_cache_clusters   = var.environment == "production" ? 2 : 1
  port                 = 6379

  subnet_group_name    = aws_elasticache_subnet_group.main.name
  security_group_ids   = [aws_security_group.redis.id]
  parameter_group_name = aws_elasticache_parameter_group.redis.name

  automatic_failover_enabled = var.environment == "production" ? true : false
  multi_az_enabled           = var.environment == "production" ? true : false
  at_rest_encryption_enabled = true
  transit_encryption_enabled = false

  tags = {
    Name = "${locals.name_prefix}-redis"
  }
}

# Store Redis URL in AWS Secrets Manager
resource "aws_secretsmanager_secret" "redis_url" {
  name                    = "${locals.name_prefix}/redis-url"
  recovery_window_in_days = 0

  tags = {
    Name = "${locals.name_prefix}-redis-url-secret"
  }
}

resource "aws_secretsmanager_secret_version" "redis_url" {
  secret_id     = aws_secretsmanager_secret.redis_url.id
  secret_string = "redis://${aws_elasticache_replication_group.redis.primary_endpoint_address}:6379/0"
}
