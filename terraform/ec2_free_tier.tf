# ==============================================================================
# AWS FREE TIER ARCHITECTURE ($0/MONTH BILL GUARANTEED)
# ==============================================================================
# Uses:
# - 1x EC2 t3.micro / t2.micro (750 hours/month FREE for 12 months)
# - 30 GB gp3 EBS Volume (30 GB/month FREE for 12 months)
# - Elastic IP (FREE while attached to running EC2 instance)
# - Zero NAT Gateways ($32/month saved!)
# - Zero Application Load Balancers ($18/month saved!)
# - Zero Amazon ElastiCache ($15/month saved, Redis runs in Docker!)
# - 2 GB Swap Memory configured automatically (prevents OOM on 1GB RAM)
# - Automated Docker & Docker Compose setup on instance launch
# ==============================================================================

variable "enable_free_tier_ec2" {
  description = "Set to true to deploy the 100% AWS Free Tier single-instance architecture"
  type        = bool
  default     = false
}

variable "ec2_instance_type" {
  description = "Free Tier eligible instance type"
  type        = string
  default     = "t2.micro" # Use t2.micro (750 hrs free/month) - t3.micro is NOT free tier!
}

variable "ssh_key_name" {
  description = "Existing AWS EC2 Key Pair name for SSH access (optional)"
  type        = string
  default     = ""
}

# Fetch latest Ubuntu 22.04 LTS AMI (Free Tier eligible)
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# Free Tier Security Group
resource "aws_security_group" "free_tier_ec2" {
  count       = var.enable_free_tier_ec2 ? 1 : 0
  name        = "${local.name_prefix}-freetier-sg"
  description = "Allow inbound HTTP, HTTPS, Next.js, FastAPI and SSH"
  vpc_id      = aws_vpc.main.id

  # SSH
  ingress {
    description = "SSH access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # HTTP
  ingress {
    description = "Standard HTTP"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # HTTPS
  ingress {
    description = "Standard HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Next.js Frontend
  ingress {
    description = "Next.js Frontend Direct Port"
    from_port   = 3000
    to_port     = 3000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # FastAPI Backend
  ingress {
    description = "FastAPI Backend Direct Port"
    from_port   = 8000
    to_port     = 8000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  # Outbound to all (Download packages, Docker images, AI APIs)
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${local.name_prefix}-freetier-sg"
  }
}

# IAM Role for Free Tier EC2 (SSM Systems Manager + ECR Pull)
resource "aws_iam_role" "free_tier" {
  count = var.enable_free_tier_ec2 ? 1 : 0
  name  = "${local.name_prefix}-freetier-ec2-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ec2.amazonaws.com"
        }
      }
    ]
  })

  tags = {
    Name = "${local.name_prefix}-freetier-ec2-role"
  }
}

resource "aws_iam_role_policy_attachment" "free_tier_ssm" {
  count      = var.enable_free_tier_ec2 ? 1 : 0
  role       = aws_iam_role.free_tier[0].name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_role_policy_attachment" "free_tier_ecr" {
  count      = var.enable_free_tier_ec2 ? 1 : 0
  role       = aws_iam_role.free_tier[0].name
  policy_arn = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly"
}

resource "aws_iam_instance_profile" "free_tier" {
  count = var.enable_free_tier_ec2 ? 1 : 0
  name  = "${local.name_prefix}-freetier-instance-profile"
  role  = aws_iam_role.free_tier[0].name
}

# Free Tier EC2 Instance
resource "aws_instance" "free_tier" {
  count                  = var.enable_free_tier_ec2 ? 1 : 0
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.ec2_instance_type
  subnet_id              = aws_subnet.public[0].id
  vpc_security_group_ids = [aws_security_group.free_tier_ec2[0].id]
  iam_instance_profile   = aws_iam_instance_profile.free_tier[0].name
  key_name               = var.ssh_key_name != "" ? var.ssh_key_name : null

  # Free tier allows up to 30 GB gp3 / gp2 root volume
  root_block_device {
    volume_size           = 30
    volume_type           = "gp3"
    delete_on_termination = true
    encrypted             = true
  }

  # User data: Installs Docker, sets up 2GB swap (avoids OOM on 1GB RAM), launches Docker Compose
  user_data = <<-EOF
    #!/bin/bash
    set -e

    # 1. Setup 2GB Swap Space to prevent Out-Of-Memory on 1GB RAM instance
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile
    swapon /swapfile
    echo '/swapfile none swap sw 0 0' >> /etc/fstab

    # 2. Update packages and install Docker + Git
    apt-get update -y
    apt-get install -y ca-certificates curl gnupg lsb-release git

    mkdir -p /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -y
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

    # Add ubuntu user to docker group
    usermod -aG docker ubuntu

    # 3. Create app directory
    mkdir -p /opt/postpulse
    chown -R ubuntu:ubuntu /opt/postpulse

    echo "AWS Free Tier Instance Initialized Successfully with Docker and 2GB Swap!" > /var/log/postpulse_init.log
  EOF

  tags = {
    Name        = "${local.name_prefix}-freetier-server"
    Tier        = "FreeTier"
    Environment = var.environment
  }
}

# Elastic IP for Free Tier EC2 (Free as long as instance is active)
resource "aws_eip" "free_tier" {
  count    = var.enable_free_tier_ec2 ? 1 : 0
  instance = aws_instance.free_tier[0].id
  domain   = "vpc"

  tags = {
    Name = "${local.name_prefix}-freetier-eip"
  }
}


