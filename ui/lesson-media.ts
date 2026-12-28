import type { AppRole } from "../lib/app-design";
import {
  offerFirst,
  type Joined,
  type RoomUpdate,
  type Seat,
} from "../lib/classroom-model";
import { post, ApiError } from "../lib/client";

type Peer = { pc: RTCPeerConnection; seat: Seat; remote: MediaStream };
const gather = (pc: RTCPeerConnection) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete" || pc.signalingState === "closed")
        done();
    };
    const timer = setTimeout(done, 4200);
    pc.addEventListener("icegatheringstatechange", check);
    check();
  });

// A seat identifies one browser in one lesson. Each pair has a single offerer.
// An observer never supplies a local track and isn't a source of remote media.
export function mediaLinks(
  lesson: string,
  me: Joined,
  stream: MediaStream | null,
  show: (role: AppRole, stream: MediaStream | null) => void,
  warn: (error: string) => void,
) {
  const peers = new Map<string, Peer>();
  const as = me.role === "teacher" ? "owner" : "family";
  function forget(peer: Peer) {
    const { pc, remote, seat } = peer;
    pc.ontrack = null;
    pc.onconnectionstatechange = null;
    pc.close();
    remote.getTracks().forEach((t) => t.stop());
    peers.delete(seat.device);
    show(seat.role, null);
  }
  function report(e: unknown, peer: Peer) {
    if (
      peers.get(peer.seat.device) !== peer ||
      (e instanceof ApiError && e.status === 409)
    )
      return;
    warn(
      "Не удалось установить видеосвязь. Переподключитесь или продолжите на доске.",
    );
  }
  async function send(peer: Peer) {
    const pc = peer.pc;
    await gather(pc);
    if (peers.get(peer.seat.device) !== peer || !pc.localDescription) return;
    await post(
      "roomSignal",
      {
        lesson,
        device: me.device,
        workspace: me.workspace,
        target: peer.seat.device,
        signal: pc.localDescription.toJSON(),
      },
      as,
    );
  }
  async function offer(peer: Peer) {
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    await send(peer);
  }
  function connect(seat: Seat) {
    if (!("RTCPeerConnection" in window)) {
      warn("Этот браузер не поддерживает видеосвязь. Доска доступна.");
      return;
    }
    const pc = new RTCPeerConnection({
      iceServers: me.ice,
      bundlePolicy: "max-bundle",
    });
    const remote = new MediaStream();
    const peer = { pc, seat, remote };
    peers.set(seat.device, peer);
    pc.ontrack = ({ track }) => {
      if (seat.role === "parent" || !seat.media) {
        track.stop();
        return;
      }
      if (!remote.getTracks().includes(track)) remote.addTrack(track);
      show(seat.role, remote);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed")
        warn(
          "Видео прервалось. Проверьте сеть и переподключитесь. Доска остаётся доступной.",
        );
    };
    if (offerFirst(me.role, seat.role)) {
      for (const kind of ["audio", "video"]) {
        const track = stream?.getTracks().find((t) => t.kind === kind);
        if (track && stream)
          pc.addTransceiver(track, {
            direction:
              seat.role === "parent" || !seat.media ? "sendonly" : "sendrecv",
            streams: [stream],
          });
        else if (seat.media) pc.addTransceiver(kind, { direction: "recvonly" });
      }
      void offer(peer).catch((e) => report(e, peer));
    } else if (stream && me.role !== "parent") {
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    }
  }
  async function handle(peer: Peer, signal: RTCSessionDescriptionInit) {
    const pc = peer.pc;
    await pc.setRemoteDescription(signal);
    if (signal.type === "offer") {
      await pc.setLocalDescription(await pc.createAnswer());
      await send(peer);
    }
  }
  return {
    sync({ seats, signals }: RoomUpdate) {
      const ids = new Set(seats.map((s) => s.device));
      for (const peer of peers.values())
        if (!ids.has(peer.seat.device)) forget(peer);
      for (const seat of seats) {
        if (
          seat.device === me.device ||
          peers.has(seat.device) ||
          (!seat.media && !stream)
        )
          continue;
        connect(seat);
      }
      for (const entry of signals) {
        const peer = peers.get(entry.sender);
        if (peer) void handle(peer, entry.signal).catch((e) => report(e, peer));
      }
    },
    close() {
      for (const peer of peers.values()) forget(peer);
    },
  };
}
