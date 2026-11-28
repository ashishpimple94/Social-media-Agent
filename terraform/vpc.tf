# ==============================================================================
# VPC, INTERNET GATEWAY, NAT GATEWAY, SUBNETS & ROUTE TABLES (2 AZs)
# ==============================================================================

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "${locals.name_prefix}-vpc"
  }
}

resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${locals.name_prefix}-igw"
  }
}

# Public Subnets (for ALB & NAT Gateway)
resource "aws_subnet" "public" {
  count                   = 2
  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(var.vpc_cidr, 4, count.index)
  availability_zone       = locals.azs[count.index]
  map_public_ip_on_launch = true

  tags = {
    Name = "${locals.name_prefix}-public-${locals.azs[count.index]}"
    Type = "public"
  }
}

# Private Subnets (for ECS Tasks, RDS, ElastiCache)
resource "aws_subnet" "private" {
  count             = 2
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 4, count.index + 2)
  availability_zone = locals.azs[count.index]

  tags = {
    Name = "${locals.name_prefix}-private-${locals.azs[count.index]}"
    Type = "private"
  }
}

# Database Subnets (isolated for RDS & ElastiCache)
resource "aws_subnet" "database" {
  count             = 2
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 4, count.index + 4)
  availability_zone = locals.azs[count.index]

  tags = {
    Name = "${locals.name_prefix}-database-${locals.azs[count.index]}"
    Type = "database"
  }
}

# Elastic IP for NAT Gateway (Disabled in Free Tier to save $32/mo)
resource "aws_eip" "nat" {
  count      = var.enable_free_tier_ec2 ? 0 : 1
  domain     = "vpc"
  depends_on = [aws_internet_gateway.igw]

  tags = {
    Name = "${locals.name_prefix}-nat-eip"
  }
}

# NAT Gateway (enables outbound internet access for private subnets)
resource "aws_nat_gateway" "nat" {
  count         = var.enable_free_tier_ec2 ? 0 : 1
  allocation_id = aws_eip.nat[0].id
  subnet_id     = aws_subnet.public[0].id

  tags = {
    Name = "${locals.name_prefix}-nat-gw"
  }
}

# Public Route Table
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }

  tags = {
    Name = "${locals.name_prefix}-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  count          = 2
  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

# Private Route Table
resource "aws_route_table" "private" {
  count  = var.enable_free_tier_ec2 ? 0 : 1
  vpc_id = aws_vpc.main.id

  route {
    cidr_block     = "0.0.0.0/0"
    nat_gateway_id = aws_nat_gateway.nat[0].id
  }

  tags = {
    Name = "${locals.name_prefix}-private-rt"
  }
}

resource "aws_route_table_association" "private" {
  count          = var.enable_free_tier_ec2 ? 0 : 2
  subnet_id      = aws_subnet.private[count.index].id
  route_table_id = aws_route_table.private[0].id
}

resource "aws_route_table_association" "database" {
  count          = var.enable_free_tier_ec2 ? 0 : 2
  subnet_id      = aws_subnet.database[count.index].id
  route_table_id = aws_route_table.private[0].id
}
