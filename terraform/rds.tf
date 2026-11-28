# ==============================================================================
# AMAZON RDS POSTGRESQL 16 (MULTI-AZ PRODUCTION DATABASE)
# ==============================================================================

resource "random_password" "db_password" {
  length  = 24
  special = false
}

resource "aws_db_subnet_group" "main" {
  name        = "${locals.name_prefix}-db-subnet-group"
  description = "Subnet group for RDS PostgreSQL"
  subnet_ids  = aws_subnet.database[*].id

  tags = {
    Name = "${locals.name_prefix}-db-subnet-group"
  }
}

resource "aws_db_instance" "postgres" {
  identifier        = "${locals.name_prefix}-postgres"
  engine            = "postgres"
  engine_version    = "16.1"
  instance_class    = var.db_instance_class
  allocated_storage = 50
  max_allocated_storage = 200
  storage_type      = "gp3"

  db_name  = var.db_name
  username = var.db_username
  password = random_password.db_password.result

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  multi_az               = var.environment == "production" ? true : false
  publicly_accessible    = false
  skip_final_snapshot    = var.environment == "production" ? false : true
  final_snapshot_identifier = "${locals.name_prefix}-postgres-final-snapshot"
  deletion_protection    = var.environment == "production" ? true : false

  backup_retention_period   = 14
  backup_window             = "03:00-04:00"
  maintenance_window        = "Sun:04:30-Sun:05:30"
  auto_minor_version_upgrade = true

  tags = {
    Name = "${locals.name_prefix}-postgres"
  }
}

# Store Database URL in AWS Secrets Manager
resource "aws_secretsmanager_secret" "database_url" {
  name                    = "${locals.name_prefix}/database-url"
  recovery_window_in_days = 0

  tags = {
    Name = "${locals.name_prefix}-database-url-secret"
  }
}

resource "aws_secretsmanager_secret_version" "database_url" {
  secret_id     = aws_secretsmanager_secret.database_url.id
  secret_string = "postgresql+asyncpg://${var.db_username}:${random_password.db_password.result}@${aws_db_instance.postgres.endpoint}/${var.db_name}"
}
