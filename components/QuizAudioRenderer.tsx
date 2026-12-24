"use client";

import { useEffect, useState } from "react";
import {
  AudioTrack,
  useLocalParticipant,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { RoomEvent, Track } from "livekit-client";

export function QuizAudioRenderer() {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const [, setTick] = useState(0);

  useEffect(() => {
    const onAttrChange = () => setTick((t) => t + 1);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    };
  }, [room]);

  const audioTracks = useTracks([
    Track.Source.Microphone,
    Track.Source.ScreenShareAudio,
  ]);
  const myTeam = localParticipant.attributes?.team;

  return (
    <>
      {audioTracks
        .filter((t) => !t.participant.isLocal)
        .map((trackRef) => {
          const speakerTeam = trackRef.participant.attributes?.team;
          const speakerMode = trackRef.participant.attributes?.talkMode || "team";

          const canHear =
            speakerTeam === "Host" ||
            speakerMode === "all" ||
            speakerTeam === myTeam ||
            trackRef.source === Track.Source.ScreenShareAudio;

          return (
            <AudioTrack
              key={`${trackRef.participant.identity}-${trackRef.source}`}
              trackRef={trackRef}
              muted={!canHear}
            />
          );
        })}
    </>
  );
}
