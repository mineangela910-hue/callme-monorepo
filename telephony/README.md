# CallMe Telephony Engine

FreeSWITCH-based telephony engine with WebRTC support.

## Components

- **FreeSWITCH**: Core telephony (SIP, RTP, media processing)
- **Kamailio** (optional): SIP proxy for load balancing
- **WebRTC Gateway**: Browser-based softphone via WebSocket

## Configuration

### FreeSWITCH
- `conf/dialplan/` - Call routing dialplans
- `conf/sip_profiles/` - SIP profiles (internal/external)

### Ports
- 5060: SIP (UDP/TCP)
- 5080: SIP external
- 8021: Event Socket Layer (ESL)
- 7443: WebSocket Secure (WSS) for WebRTC
- 16384-16484: RTP media

## Quick Start

```bash
docker-compose up freeswitch
```
