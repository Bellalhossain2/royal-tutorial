import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { roomName, participantName } = await req.json();

    if (!roomName || !participantName) {
      return NextResponse.json({ error: "Missing roomName or participantName" }, { status: 400 });
    }

    const wsUrl = process.env.wss://royal-tutorial-e0o38kdi.livekit.cloud;
    const apiKey = process.env.APITZdduKMHQhj9;
    const apiSecret = process.env.Em4rxWllZ6164eBIrG1DIeC9XFHmcDOOs3sUqNfgODEB;

    if (!apiKey || !apiSecret || !wsUrl) {
      return NextResponse.json({ error: "LiveKit env vars missing in Vercel" }, { status: 500 });
    }

    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      name: participantName,
    });

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    return NextResponse.json({ token, url: wsUrl });
  } catch (e) {
    return NextResponse.json({ error: "Failed to create token" }, { status: 500 });
  }
} 
