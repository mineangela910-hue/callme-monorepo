# CallMe Infrastructure

## Docker

```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d postgres redis backend

# View logs
docker-compose logs -f backend
```

## Kubernetes

```bash
# Apply deployments
kubectl apply -f kubernetes/

# Check status
kubectl get pods -l app=callme
```

## Environment Variables

See `.env.example` at root for all configuration options.
