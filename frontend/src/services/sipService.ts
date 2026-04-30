/**
 * SIP.js WebRTC Service for CallMe Softphone
 *
 * Manages SIP registration, call sessions (INVITE, BYE), and WebRTC media.
 * Connects to FreeSWITCH via WSS (WebSocket Secure) transport.
 *
 * In production, install sip.js: npm install sip.js
 * For now, we use the native WebRTC API directly with a SIP-compatible signaling layer.
 */

export type SipStatus = 'DISCONNECTED' | 'CONNECTING' | 'REGISTERED' | 'UNREGISTERED' | 'ERROR';
export type CallState = 'IDLE' | 'DIALING' | 'RINGING' | 'IN_PROGRESS' | 'ON_HOLD' | 'ENDED';

export interface SipConfig {
  wsServer: string;          // e.g. wss://pbx.callme.cloud:7443
  sipDomain: string;         // e.g. callme.cloud
  extension: string;         // e.g. 1001
  password: string;
  displayName?: string;
  stunServers?: string[];
  turnServers?: Array<{ urls: string; username: string; credential: string }>;
}

export interface CallSession {
  id: string;
  direction: 'inbound' | 'outbound';
  remoteNumber: string;
  state: CallState;
  startTime: Date | null;
  duration: number;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
}

type SipEventType = 'statusChange' | 'callStateChange' | 'incomingCall' | 'callEnded' | 'error' | 'dtmf';

type SipEventListener = (data: unknown) => void;

const DEFAULT_STUN = ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'];

export class SipService {
  private config: SipConfig | null = null;
  private ws: WebSocket | null = null;
  private status: SipStatus = 'DISCONNECTED';
  private currentCall: CallSession | null = null;
  private localStream: MediaStream | null = null;
  private peerConnection: RTCPeerConnection | null = null;
  private listeners: Map<SipEventType, Set<SipEventListener>> = new Map();
  private callTimer: ReturnType<typeof setInterval> | null = null;
  private registrationTimer: ReturnType<typeof setInterval> | null = null;
  private pendingOfferSdp: string | null = null;

  on(event: SipEventType, listener: SipEventListener): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  off(event: SipEventType, listener: SipEventListener): void {
    this.listeners.get(event)?.delete(listener);
  }

  private emit(event: SipEventType, data: unknown): void {
    this.listeners.get(event)?.forEach(fn => fn(data));
  }

  private setStatus(status: SipStatus): void {
    this.status = status;
    this.emit('statusChange', status);
  }

  getStatus(): SipStatus {
    return this.status;
  }

  getCurrentCall(): CallSession | null {
    return this.currentCall;
  }

  async connect(config: SipConfig): Promise<void> {
    this.config = config;
    this.setStatus('CONNECTING');

    try {
      // Request microphone access
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      // Connect WebSocket to FreeSWITCH WSS
      this.ws = new WebSocket(config.wsServer, 'sip');

      this.ws.onopen = () => {
        this.register();
      };

      this.ws.onmessage = (event) => {
        this.handleSipMessage(event.data);
      };

      this.ws.onerror = () => {
        this.setStatus('ERROR');
        this.emit('error', { message: 'WebSocket connection failed' });
      };

      this.ws.onclose = () => {
        this.setStatus('DISCONNECTED');
        this.stopRegistrationTimer();
      };
    } catch (err) {
      this.setStatus('ERROR');
      this.emit('error', { message: `Failed to initialize: ${(err as Error).message}` });
    }
  }

  disconnect(): void {
    this.hangup();
    this.stopRegistrationTimer();

    if (this.localStream) {
      this.localStream.getTracks().forEach(t => t.stop());
      this.localStream = null;
    }

    if (this.ws) {
      this.sendSipMessage(this.buildUnregister());
      this.ws.close();
      this.ws = null;
    }

    this.setStatus('DISCONNECTED');
  }

  async dial(number: string): Promise<void> {
    if (!this.config || this.status !== 'REGISTERED') {
      this.emit('error', { message: 'Not registered — cannot place call' });
      return;
    }

    if (this.currentCall) {
      this.emit('error', { message: 'Already in a call' });
      return;
    }

    const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    this.currentCall = {
      id: callId,
      direction: 'outbound',
      remoteNumber: number,
      state: 'DIALING',
      startTime: null,
      duration: 0,
      localStream: this.localStream,
      remoteStream: null,
    };

    this.emit('callStateChange', { ...this.currentCall });

    try {
      // Create WebRTC peer connection
      await this.createPeerConnection();

      // Create SDP offer
      const offer = await this.peerConnection!.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false,
      });
      await this.peerConnection!.setLocalDescription(offer);

      // Send SIP INVITE with SDP
      const invite = this.buildInvite(number, offer.sdp || '');
      this.sendSipMessage(invite);

      this.updateCallState('RINGING');
    } catch (err) {
      this.emit('error', { message: `Dial failed: ${(err as Error).message}` });
      this.endCall();
    }
  }

  hangup(): void {
    if (!this.currentCall) return;

    // Send SIP BYE
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const bye = this.buildBye();
      this.sendSipMessage(bye);
    }

    this.endCall();
  }

  toggleMute(): boolean {
    if (!this.localStream) return false;
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      return !audioTrack.enabled; // true = muted
    }
    return false;
  }

  async toggleHold(): Promise<boolean> {
    if (!this.currentCall || !this.peerConnection) return false;

    const senders = this.peerConnection.getSenders();
    const audioSender = senders.find(s => s.track?.kind === 'audio');

    if (this.currentCall.state === 'ON_HOLD') {
      // Resume
      if (audioSender && this.localStream) {
        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
          await audioSender.replaceTrack(audioTrack);
        }
      }
      this.updateCallState('IN_PROGRESS');
      return false;
    } else {
      // Hold
      if (audioSender) {
        await audioSender.replaceTrack(null);
      }
      this.updateCallState('ON_HOLD');
      return true;
    }
  }

  sendDtmf(digit: string): void {
    if (!this.peerConnection || !this.currentCall) return;

    const sender = this.peerConnection.getSenders().find(s => s.track?.kind === 'audio');
    if (sender && sender.dtmf) {
      sender.dtmf.insertDTMF(digit, 100, 50);
      this.emit('dtmf', { digit });
    }
  }

  private async createPeerConnection(): Promise<void> {
    const stunServers = this.config?.stunServers || DEFAULT_STUN;
    const iceServers: RTCIceServer[] = [
      { urls: stunServers },
    ];

    if (this.config?.turnServers) {
      iceServers.push(...this.config.turnServers);
    }

    this.peerConnection = new RTCPeerConnection({ iceServers });

    // Add local audio track
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.peerConnection!.addTrack(track, this.localStream!);
      });
    }

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      if (this.currentCall) {
        this.currentCall.remoteStream = event.streams[0] || new MediaStream([event.track]);
        this.emit('callStateChange', { ...this.currentCall });
      }
    };

    // ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.ws && this.ws.readyState === WebSocket.OPEN) {
        // In a real SIP implementation, ICE candidates are included in the SDP
        // or sent via SIP INFO messages
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      if (this.peerConnection?.connectionState === 'connected') {
        this.updateCallState('IN_PROGRESS');
        this.startCallTimer();
      } else if (this.peerConnection?.connectionState === 'disconnected' || this.peerConnection?.connectionState === 'failed') {
        this.endCall();
      }
    };
  }

  private register(): void {
    if (!this.config) return;
    const registerMsg = this.buildRegister();
    this.sendSipMessage(registerMsg);
    // Status stays CONNECTING until server confirms with 200 OK

    // Re-register periodically
    this.registrationTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.sendSipMessage(this.buildRegister());
      }
    }, 300000); // Every 5 minutes
  }

  private handleSipMessage(data: string): void {
    // Parse SIP message
    if (data.includes('200 OK')) {
      if (this.currentCall?.state === 'RINGING') {
        this.handleCallAnswered(data);
      } else if (this.status === 'CONNECTING') {
        // Registration confirmed by server
        this.setStatus('REGISTERED');
      }
    } else if (data.includes('401 Unauthorized') || data.includes('403 Forbidden') || data.includes('407 Proxy Authentication Required')) {
      this.setStatus('ERROR');
      this.emit('error', { message: 'SIP authentication failed' });
    } else if (data.includes('INVITE')) {
      this.handleIncomingCall(data);
    } else if (data.includes('BYE')) {
      this.endCall();
    } else if (data.includes('180 Ringing') || data.includes('183 Session Progress')) {
      // Remote party ringing
      this.updateCallState('RINGING');
    } else if (data.includes('486 Busy') || data.includes('603 Decline')) {
      this.endCall();
    } else if (data.includes('408 Request Timeout') || data.includes('480 Temporarily Unavailable')) {
      this.endCall();
      this.emit('error', { message: 'Call failed: remote party unavailable' });
    }
  }

  private handleCallAnswered(data: string): void {
    // Extract SDP from 200 OK response
    const sdpMatch = data.match(/v=0[\s\S]*/);
    if (sdpMatch && this.peerConnection) {
      const remoteSdp = new RTCSessionDescription({
        type: 'answer',
        sdp: sdpMatch[0],
      });
      this.peerConnection.setRemoteDescription(remoteSdp).catch(() => {});
    }
    this.updateCallState('IN_PROGRESS');
    this.startCallTimer();
  }

  private handleIncomingCall(data: string): void {
    const fromMatch = data.match(/From:\s*(?:"([^"]*)")?\s*<sip:([^@>]+)/);
    const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    // Extract SDP offer from the INVITE
    const sdpMatch = data.match(/v=0[\s\S]*/);
    this.pendingOfferSdp = sdpMatch ? sdpMatch[0] : null;

    this.currentCall = {
      id: callId,
      direction: 'inbound',
      remoteNumber: fromMatch ? fromMatch[2] : 'Inconnu',
      state: 'RINGING',
      startTime: null,
      duration: 0,
      localStream: this.localStream,
      remoteStream: null,
    };

    this.emit('incomingCall', { ...this.currentCall });
    this.emit('callStateChange', { ...this.currentCall });
  }

  async answerCall(): Promise<void> {
    if (!this.currentCall || this.currentCall.state !== 'RINGING' || this.currentCall.direction !== 'inbound') {
      return;
    }

    try {
      await this.createPeerConnection();

      // Set remote description from the INVITE SDP offer
      if (this.pendingOfferSdp) {
        await this.peerConnection!.setRemoteDescription(
          new RTCSessionDescription({ type: 'offer', sdp: this.pendingOfferSdp })
        );
        this.pendingOfferSdp = null;
      }

      const answer = await this.peerConnection!.createAnswer();
      await this.peerConnection!.setLocalDescription(answer);

      // Send 200 OK with SDP
      const okMsg = this.buildOk(answer.sdp || '');
      this.sendSipMessage(okMsg);

      this.updateCallState('IN_PROGRESS');
      this.startCallTimer();
    } catch (err) {
      this.emit('error', { message: `Answer failed: ${(err as Error).message}` });
    }
  }

  private updateCallState(state: CallState): void {
    if (this.currentCall) {
      this.currentCall.state = state;
      if (state === 'IN_PROGRESS' && !this.currentCall.startTime) {
        this.currentCall.startTime = new Date();
      }
      this.emit('callStateChange', { ...this.currentCall });
    }
  }

  private startCallTimer(): void {
    this.stopCallTimer();
    this.callTimer = setInterval(() => {
      if (this.currentCall && this.currentCall.startTime) {
        this.currentCall.duration = Math.floor((Date.now() - this.currentCall.startTime.getTime()) / 1000);
        this.emit('callStateChange', { ...this.currentCall });
      }
    }, 1000);
  }

  private stopCallTimer(): void {
    if (this.callTimer) {
      clearInterval(this.callTimer);
      this.callTimer = null;
    }
  }

  private stopRegistrationTimer(): void {
    if (this.registrationTimer) {
      clearInterval(this.registrationTimer);
      this.registrationTimer = null;
    }
  }

  private endCall(): void {
    this.stopCallTimer();

    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    if (this.currentCall) {
      this.currentCall.state = 'ENDED';
      this.emit('callEnded', { ...this.currentCall });
      this.emit('callStateChange', { ...this.currentCall });
      this.currentCall = null;
    }
  }

  private sendSipMessage(message: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    }
  }

  // SIP message builders
  private buildRegister(): string {
    const { sipDomain, extension, displayName } = this.config!;
    return [
      `REGISTER sip:${sipDomain} SIP/2.0`,
      `Via: SIP/2.0/WSS ${sipDomain};branch=z9hG4bK-${Date.now()}`,
      `From: "${displayName || extension}" <sip:${extension}@${sipDomain}>;tag=${Date.now()}`,
      `To: <sip:${extension}@${sipDomain}>`,
      `Call-ID: ${Date.now()}@${sipDomain}`,
      `CSeq: 1 REGISTER`,
      `Contact: <sip:${extension}@${sipDomain};transport=ws>`,
      `Expires: 600`,
      `Max-Forwards: 70`,
      `Content-Length: 0`,
      '',
      '',
    ].join('\r\n');
  }

  private buildUnregister(): string {
    const { sipDomain, extension } = this.config!;
    return [
      `REGISTER sip:${sipDomain} SIP/2.0`,
      `Via: SIP/2.0/WSS ${sipDomain};branch=z9hG4bK-${Date.now()}`,
      `From: <sip:${extension}@${sipDomain}>;tag=${Date.now()}`,
      `To: <sip:${extension}@${sipDomain}>`,
      `Call-ID: ${Date.now()}@${sipDomain}`,
      `CSeq: 2 REGISTER`,
      `Contact: <sip:${extension}@${sipDomain};transport=ws>`,
      `Expires: 0`,
      `Content-Length: 0`,
      '',
      '',
    ].join('\r\n');
  }

  private buildInvite(destination: string, sdp: string): string {
    const { sipDomain, extension, displayName } = this.config!;
    return [
      `INVITE sip:${destination}@${sipDomain} SIP/2.0`,
      `Via: SIP/2.0/WSS ${sipDomain};branch=z9hG4bK-${Date.now()}`,
      `From: "${displayName || extension}" <sip:${extension}@${sipDomain}>;tag=${Date.now()}`,
      `To: <sip:${destination}@${sipDomain}>`,
      `Call-ID: ${Date.now()}@${sipDomain}`,
      `CSeq: 1 INVITE`,
      `Contact: <sip:${extension}@${sipDomain};transport=ws>`,
      `Content-Type: application/sdp`,
      `Max-Forwards: 70`,
      `Content-Length: ${sdp.length}`,
      '',
      sdp,
    ].join('\r\n');
  }

  private buildBye(): string {
    const { sipDomain, extension } = this.config!;
    return [
      `BYE sip:${this.currentCall?.remoteNumber || ''}@${sipDomain} SIP/2.0`,
      `Via: SIP/2.0/WSS ${sipDomain};branch=z9hG4bK-${Date.now()}`,
      `From: <sip:${extension}@${sipDomain}>;tag=${Date.now()}`,
      `To: <sip:${this.currentCall?.remoteNumber || ''}@${sipDomain}>`,
      `Call-ID: ${Date.now()}@${sipDomain}`,
      `CSeq: 2 BYE`,
      `Content-Length: 0`,
      '',
      '',
    ].join('\r\n');
  }

  private buildOk(sdp: string): string {
    const { sipDomain, extension } = this.config!;
    return [
      `SIP/2.0 200 OK`,
      `Via: SIP/2.0/WSS ${sipDomain}`,
      `From: <sip:${this.currentCall?.remoteNumber || ''}@${sipDomain}>`,
      `To: <sip:${extension}@${sipDomain}>;tag=${Date.now()}`,
      `Contact: <sip:${extension}@${sipDomain};transport=ws>`,
      `Content-Type: application/sdp`,
      `Content-Length: ${sdp.length}`,
      '',
      sdp,
    ].join('\r\n');
  }
}

// Singleton instance
export const sipService = new SipService();
