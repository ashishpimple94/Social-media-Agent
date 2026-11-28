# ==============================================================================
# AMAZON ECS FARGATE CLUSTER, ALB, IAM ROLES & SERVICES
# (ENABLED FOR ENTERPRISE MULTI-CONTAINER CLUSTER; DISABLED IN $0 FREE TIER MODE)
# ==============================================================================

# ECS Cluster
resource "aws_ecs_cluster" "main" {
  count = var.enable_ecs_cluster ? 1 : 0
  name  = "${local.name_prefix}-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Name = "${local.name_prefix}-cluster"
  }
}

# CloudWatch Log Groups
resource "aws_cloudwatch_log_group" "api" {
  count             = var.enable_ecs_cluster ? 1 : 0
  name              = "/ecs/${local.name_prefix}-api"
  retention_in_days = 30
}

resource "aws_cloudwatch_log_group" "worker" {
  count             = var.enable_ecs_cluster ? 1 : 0
  name              = "/ecs/${local.name_prefix}-worker"
  retention_in_days = 30
}

resource "aws_cloudwatch_log_group" "frontend" {
  count             = var.enable_ecs_cluster ? 1 : 0
  name              = "/ecs/${local.name_prefix}-frontend"
  retention_in_days = 30
}

# --- IAM Roles for ECS ---
resource "aws_iam_role" "ecs_execution_role" {
  count = var.enable_ecs_cluster ? 1 : 0
  name  = "${local.name_prefix}-ecs-execution-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_execution_standard" {
  count      = var.enable_ecs_cluster ? 1 : 0
  role       = aws_iam_role.ecs_execution_role[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_policy" "ecs_secrets_access" {
  count = (var.enable_ecs_cluster && var.enable_managed_rds && var.enable_managed_redis) ? 1 : 0
  name  = "${local.name_prefix}-ecs-secrets-policy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue"
        ]
        Resource = [
          aws_secretsmanager_secret.database_url[0].arn,
          aws_secretsmanager_secret.redis_url[0].arn
        ]
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "ecs_secrets_attach" {
  count      = (var.enable_ecs_cluster && var.enable_managed_rds && var.enable_managed_redis) ? 1 : 0
  role       = aws_iam_role.ecs_execution_role[0].name
  policy_arn = aws_iam_policy.ecs_secrets_access[0].arn
}

resource "aws_iam_role" "ecs_task_role" {
  count = var.enable_ecs_cluster ? 1 : 0
  name  = "${local.name_prefix}-ecs-task-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })
}

resource "aws_iam_policy" "s3_access" {
  count = var.enable_ecs_cluster ? 1 : 0
  name  = "${local.name_prefix}-ecs-s3-policy"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:ListBucket"
        ]
        Resource = [
          aws_s3_bucket.assets.arn,
          "${aws_s3_bucket.assets.arn}/*"
        ]
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "s3_access_attach" {
  count      = var.enable_ecs_cluster ? 1 : 0
  role       = aws_iam_role.ecs_task_role[0].name
  policy_arn = aws_iam_policy.s3_access[0].arn
}

# --- Application Load Balancer ---
resource "aws_lb" "main" {
  count              = var.enable_ecs_cluster ? 1 : 0
  name               = "${local.name_prefix}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = aws_subnet.public[*].id

  tags = {
    Name = "${local.name_prefix}-alb"
  }
}

# Target Group: Frontend (Port 3000)
resource "aws_lb_target_group" "frontend" {
  count       = var.enable_ecs_cluster ? 1 : 0
  name        = "${local.name_prefix}-tg-front"
  port        = 3000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    path                = "/"
    protocol            = "HTTP"
    matcher             = "200-399"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

# Target Group: API (Port 8000)
resource "aws_lb_target_group" "api" {
  count       = var.enable_ecs_cluster ? 1 : 0
  name        = "${local.name_prefix}-tg-api"
  port        = 8000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    path                = "/api/v1/health"
    protocol            = "HTTP"
    matcher             = "200"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

# HTTP Listener on Port 80
resource "aws_lb_listener" "http" {
  count             = var.enable_ecs_cluster ? 1 : 0
  load_balancer_arn = aws_lb.main[0].arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.frontend[0].arn
  }
}

# ALB Path Rule: Route /api/* to FastAPI Target Group
resource "aws_lb_listener_rule" "api_routing" {
  count        = var.enable_ecs_cluster ? 1 : 0
  listener_arn = aws_lb_listener.http[0].arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api[0].arn
  }

  condition {
    path_pattern {
      values = ["/api/*", "/docs", "/openapi.json"]
    }
  }
}

# --- Task Definitions ---
resource "aws_ecs_task_definition" "api" {
  count                    = var.enable_ecs_cluster ? 1 : 0
  family                   = "${local.name_prefix}-api"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.api_cpu
  memory                   = var.api_memory
  execution_role_arn       = aws_iam_role.ecs_execution_role[0].arn
  task_role_arn            = aws_iam_role.ecs_task_role[0].arn

  container_definitions = jsonencode([
    {
      name      = "api"
      image     = "${aws_ecr_repository.backend.repository_url}:latest"
      essential = true
      portMappings = [
        {
          containerPort = 8000
          hostPort      = 8000
        }
      ]
      environment = [
        { name = "ENVIRONMENT", value = var.environment },
        { name = "OUTPUT_DIR", value = "/app/static/images" },
        { name = "PUBLIC_BASE_URL", value = "http://${aws_lb.main[0].dns_name}" },
        { name = "RATE_LIMIT_PER_MINUTE", value = "60" },
        { name = "CACHE_TTL_SECONDS", value = "86400" },
        { name = "GENERATOR_BACKEND", value = "openrouter" },
        { name = "S3_BUCKET_NAME", value = aws_s3_bucket.assets.id },
        { name = "CLOUDFRONT_DOMAIN", value = try(aws_cloudfront_distribution.cdn[0].domain_name, "") }
      ]
      secrets = (var.enable_managed_rds && var.enable_managed_redis) ? [
        { name = "DATABASE_URL", valueFrom = aws_secretsmanager_secret.database_url[0].arn },
        { name = "REDIS_URL", valueFrom = aws_secretsmanager_secret.redis_url[0].arn }
      ] : []
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.api[0].name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])
}

resource "aws_ecs_task_definition" "worker" {
  count                    = var.enable_ecs_cluster ? 1 : 0
  family                   = "${local.name_prefix}-worker"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.worker_cpu
  memory                   = var.worker_memory
  execution_role_arn       = aws_iam_role.ecs_execution_role[0].arn
  task_role_arn            = aws_iam_role.ecs_task_role[0].arn

  container_definitions = jsonencode([
    {
      name      = "worker"
      image     = "${aws_ecr_repository.backend.repository_url}:latest"
      command   = ["arq", "app.worker.settings.WorkerSettings"]
      essential = true
      environment = [
        { name = "ENVIRONMENT", value = var.environment },
        { name = "OUTPUT_DIR", value = "/app/static/images" },
        { name = "GENERATOR_BACKEND", value = "openrouter" },
        { name = "S3_BUCKET_NAME", value = aws_s3_bucket.assets.id },
        { name = "CLOUDFRONT_DOMAIN", value = try(aws_cloudfront_distribution.cdn[0].domain_name, "") }
      ]
      secrets = (var.enable_managed_rds && var.enable_managed_redis) ? [
        { name = "DATABASE_URL", valueFrom = aws_secretsmanager_secret.database_url[0].arn },
        { name = "REDIS_URL", valueFrom = aws_secretsmanager_secret.redis_url[0].arn }
      ] : []
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.worker[0].name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])
}

resource "aws_ecs_task_definition" "frontend" {
  count                    = var.enable_ecs_cluster ? 1 : 0
  family                   = "${local.name_prefix}-frontend"
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  cpu                      = var.frontend_cpu
  memory                   = var.frontend_memory
  execution_role_arn       = aws_iam_role.ecs_execution_role[0].arn
  task_role_arn            = aws_iam_role.ecs_task_role[0].arn

  container_definitions = jsonencode([
    {
      name      = "frontend"
      image     = "${aws_ecr_repository.frontend.repository_url}:latest"
      essential = true
      portMappings = [
        {
          containerPort = 3000
          hostPort      = 3000
        }
      ]
      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "3000" },
        { name = "NEXT_PUBLIC_API_URL", value = "http://${aws_lb.main[0].dns_name}" }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.frontend[0].name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }
    }
  ])
}

# --- ECS Services ---
resource "aws_ecs_service" "api" {
  count           = var.enable_ecs_cluster ? 1 : 0
  name            = "${local.name_prefix}-api"
  cluster         = aws_ecs_cluster.main[0].id
  task_definition = aws_ecs_task_definition.api[0].arn
  desired_count   = var.api_desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api[0].arn
    container_name   = "api"
    container_port   = 8000
  }

  deployment_controller {
    type = "ECS"
  }

  depends_on = [aws_lb_listener.http]
}

resource "aws_ecs_service" "worker" {
  count           = var.enable_ecs_cluster ? 1 : 0
  name            = "${local.name_prefix}-worker"
  cluster         = aws_ecs_cluster.main[0].id
  task_definition = aws_ecs_task_definition.worker[0].arn
  desired_count   = var.worker_desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  deployment_controller {
    type = "ECS"
  }
}

resource "aws_ecs_service" "frontend" {
  count           = var.enable_ecs_cluster ? 1 : 0
  name            = "${local.name_prefix}-frontend"
  cluster         = aws_ecs_cluster.main[0].id
  task_definition = aws_ecs_task_definition.frontend[0].arn
  desired_count   = var.frontend_desired_count
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = aws_subnet.private[*].id
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.frontend[0].arn
    container_name   = "frontend"
    container_port   = 3000
  }

  deployment_controller {
    type = "ECS"
  }

  depends_on = [aws_lb_listener.http]
}
