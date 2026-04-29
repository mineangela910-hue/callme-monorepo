# CALLME Database Schema

## Overview

PostgreSQL schema for multi-tenant SaaS Call Center platform.

## Tables

### Tenants
- `id`: Unique tenant identifier
- `name`: Organization name
- `email`: Primary contact
- `status`: active|suspended|deleted
- `createdAt`, `updatedAt`

### Users
- `id`: User ID
- `tenantId`: Foreign key to Tenants
- `email`: User email (unique per tenant)
- `firstName`, `lastName`
- `role`: admin|manager|supervisor|agent
- `createdAt`, `updatedAt`

### Leads
- `id`: Lead ID
- `tenantId`: Multi-tenant isolation
- `firstName`, `lastName`, `phone`, `email`
- `source`: campaign|import|manual|api
- `status`: new|contacted|qualified|converted|lost
- `score`: Lead quality score (1-100)
- `createdAt`, `updatedAt`

### Calls
- `id`: Call ID
- `tenantId`
- `leadId`: Foreign key
- `agentId`: Foreign key to Users
- `campaignId`: Foreign key
- `duration`: Call duration in seconds
- `direction`: inbound|outbound
- `status`: completed|missed|voicemail
- `recording`: Call recording URL/path
- `createdAt`

### Campaigns
- `id`
- `tenantId`
- `name`: Campaign name
- `type`: manual|preview|progressive|predictive
- `status`: active|paused|completed
- `dialerConfig`: JSON configuration

### Recordings
- `id`
- `callId`
- `tenantId`
- `url`: Recording URL
- `duration`
- `transcription`: AI transcription
- `summary`: AI summary
- `qualityScore`: AI quality score

## Migration Strategy

Using Prisma for ORM + migrations.
