# SmartBasha Deployment Guide

## 🚀 Quick Start with Docker

### Prerequisites
- Docker & Docker Compose installed
- Git
- Domain name (for production)
- SSL certificate (for HTTPS)

### Development Deployment

```bash
# 1. Clone repository
git clone https://github.com/yourusername/smartbasha.git
cd smartbasha

# 2. Create .env file
cp .env.example .env

# 3. Update .env with your values
nano .env

# 4. Start services
docker-compose up -d

# 5. Check services
docker-compose ps

# 6. View logs
docker-compose logs -f backend
docker-compose logs -f frontend