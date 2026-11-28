# ==============================================================================
# AMAZON RDS POSTGRESQL 16 (FREE TIER / PRODUCTION CONFIGURABLE)
# ==============================================================================

resource "random_password" "db_password" {
  count   = var.enable_managed_rds ? 1 : 0
  length  = 24
  special = false
}

resource "aws_db_subnet_group" "main" {
  count       = var.enable_managed_rds ? 1 : 0
  name        = "${locals.name_prefix}-db-subnet-group"
  description = "Subnet group for RDS PostgreSQL"
  subnet_ids  = aws_subnet.database[*].id

  tags = {
    Name = "${locals.name_prefix}-db-subnet-group"
  }
}

resource "aws_db_instance" "postgres" {
  count             = var.enable_managed_rds ? 1 : 0
  identifier        = "${locals.name_prefix}-postgres"
  engine            = "postgres"
  engine_version    = "16.1"
  instance_class    = var.db_instance_class
  # Free tier allows up to 20 GB gp2/gp3 storage
  allocated_storage = var.enable_free_tier_mode ? 20 : 50
  max_allocated_storage = var.enable_free_tier_mode ? 20 : 200
  storage_type      = "gp3"

  db_name  = var.db_name
  username = var.db_username
  password = random_password.db_password[0].result

  db_subnet_group_name   = aws_db_subnet_group.main[0].name
  vpc_security_group_ids = [aws_security_group.rds.id]

  # Multi-AZ is NOT free tier eligible; only Single-AZ is free!
  multi_az               = (var.environment == "production" && !var.enable_free_tier_mode) ? true : false
  publicly_accessible    = false
  skip_final_snapshot    = true
  deletion_protection    = false

  backup_retention_period   = var.enable_free_tier_mode ? 1 : 14
  auto_minor_version_upgrade = true

  tags = {
    Name = "${locals.name_prefix}-postgres"
  }
}

# Store Database URL in AWS Secrets Manager
resource "aws_secretsmanager_secret" "database_url" {
  count                   = var.enable_managed_rds ? 1 : 0
  name                    = "${locals.name_prefix}/database-url"
  recovery_window_in_days = 0

  tags = {
    Name = "${locals.name_prefix}-database-url-secret"
  }
}

resource "aws_secretsmanager_secret_version" "database_url" {
  count         = var.enable_managed_rds ? 1 : 0
  secret_id     = aws_secretsmanager_secret.database_url[0].id
  secret_string = "postgresql+asyncpg://${var.db_username}:${random_password.db_password[0].result}@${aws_db_instance.postgres[0].endpoint}/${var.db_name}"
}
