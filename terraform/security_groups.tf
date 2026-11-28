# ==============================================================================
# SECURITY GROUPS (LEAST PRIVILEGE PRINCIPLE)
# ==============================================================================

# 1. Application Load Balancer Security Group (Public Web Traffic)
resource "aws_security_group" "alb" {
  name        = "${locals.name_prefix}-alb-sg"
  description = "Controls inbound web traffic to the ALB"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTP Inbound"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS Inbound"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Outbound to all"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${locals.name_prefix}-alb-sg"
  }
}

# 2. ECS Fargate Tasks Security Group (API, Worker, Frontend)
resource "aws_security_group" "ecs_tasks" {
  name        = "${locals.name_prefix}-ecs-tasks-sg"
  description = "Allows ingress from ALB only"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "Inbound from ALB to API"
    from_port       = 8000
    to_port         = 8000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  ingress {
    description     = "Inbound from ALB to Frontend"
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  egress {
    description = "Outbound internet access for external AI APIs & S3"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${locals.name_prefix}-ecs-tasks-sg"
  }
}

# 3. PostgreSQL RDS Database Security Group
resource "aws_security_group" "rds" {
  name        = "${locals.name_prefix}-rds-sg"
  description = "Allows inbound Postgres traffic from ECS tasks only"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "PostgreSQL from ECS tasks"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_tasks.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${locals.name_prefix}-rds-sg"
  }
}

# 4. ElastiCache Redis Security Group
resource "aws_security_group" "redis" {
  name        = "${locals.name_prefix}-redis-sg"
  description = "Allows inbound Redis traffic from ECS tasks only"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "Redis port from ECS tasks"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.ecs_tasks.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${locals.name_prefix}-redis-sg"
  }
}
