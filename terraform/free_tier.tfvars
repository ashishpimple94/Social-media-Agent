# ==============================================================================
# AWS FREE TIER VARIABLE PRESET ($0/MONTH BILL)
# ==============================================================================
# Run with:
#   terraform apply -var-file="free_tier.tfvars"
# or via Makefile:
#   make tf-freetier-apply
# ==============================================================================

environment          = "production"
aws_region           = "ap-south-1" # Asia Pacific (Mumbai, India)
enable_free_tier_ec2 = true
enable_ecs_cluster   = false
enable_managed_rds   = false
enable_managed_redis = false
enable_cloudfront    = false

# 750 hours/month free for 12 months on AWS Free Tier
ec2_instance_type = "t2.micro"

# Database instance class if managed RDS is ever enabled
db_instance_class = "db.t3.micro"
